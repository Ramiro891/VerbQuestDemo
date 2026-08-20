import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./TypeRush.css"
import { DIFFICULTY_CONFIG, getTimeLimit, pickTarget, type RushDifficulty, type RushTarget } from "./pace"
import { TYPE_RUSH_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import { getDeltaSeconds, applyTimeBarStyle } from "../../lib/gameLoop"
import { isCorrectAnswer } from "../../lib/answerValidation"
import { generateWritingQuestion } from "../../lib/questionEngine"
import type { Verb } from "../../types/verb"
import type { Question } from "../../types/question"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5
const ROUND_FEEDBACK_MS = 700
const REFILL_BATCH = 30
const QUEUE_LOW_WATER = 5
const FAST_ANSWER_FRACTION = 0.4

type Phase = "setup" | "playing" | "result"

const TARGETS: { value: RushTarget; label: string }[] = [
  { value: "past", label: "Past" },
  { value: "pastParticiple", label: "Past Participle" },
  { value: "mixed", label: "Mixed" },
]

const DIFFICULTIES: { value: RushDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`
}

export default function TypeRush() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [target, setTarget] = useState<RushTarget>("mixed")
  const [difficulty, setDifficulty] = useState<RushDifficulty>("easy")

  const [lives, setLives] = useState(0)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [roundIndex, setRoundIndex] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [inputValue, setInputValue] = useState("")
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)

  const queueRef = useRef<Verb[]>([])
  const timeFillRef = useRef<HTMLDivElement | null>(null)
  const timeTrackRef = useRef<HTMLDivElement | null>(null)
  const roundEndedRef = useRef(false)
  const timeLeftRef = useRef(0)
  const roundTimeLimitRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)
  const roundTimeoutRef = useRef<number | null>(null)
  const roundStartRef = useRef(0)
  const startTimeRef = useRef(0)
  const totalResponseMsRef = useRef(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const answeredRef = useRef<{ verbIds: string[]; correct: number; incorrect: number }>({
    verbIds: [],
    correct: 0,
    incorrect: 0,
  })

  function nextVerb(): Verb {
    if (queueRef.current.length < QUEUE_LOW_WATER) {
      queueRef.current = [...queueRef.current, ...pickSessionVerbs(REFILL_BATCH)]
    }
    return queueRef.current.shift() as Verb
  }

  function spawnRound(index: number) {
    const verb = nextVerb()
    const formTarget = pickTarget(target)
    const question = generateWritingQuestion(verb, formTarget)
    const config = DIFFICULTY_CONFIG[difficulty]
    const limit = getTimeLimit(index, config)

    roundEndedRef.current = false
    roundTimeLimitRef.current = limit
    timeLeftRef.current = limit
    lastTsRef.current = null
    roundStartRef.current = Date.now()
    applyTimeBarStyle(timeFillRef.current, timeTrackRef.current, 100)

    setCurrentQuestion(question)
    setInputValue("")
    setFeedback(null)
    setRoundIndex(index)
  }

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    queueRef.current = pickSessionVerbs(REFILL_BATCH)
    answeredRef.current = { verbIds: [], correct: 0, incorrect: 0 }
    totalResponseMsRef.current = 0
    startTimeRef.current = Date.now()
    setScore(0)
    setCombo(0)
    setBestStreak(0)
    setLives(config.startLives)
    setPhase("playing")
    spawnRound(0)
  }

  function endGame() {
    const durationMs = Date.now() - startTimeRef.current
    const { verbIds, correct, incorrect } = answeredRef.current
    completeSession({
      gameId: TYPE_RUSH_GAME.id,
      verbIds,
      correct,
      incorrect,
      durationMs,
      perfect: incorrect === 0 && correct > 0,
    })
    setPhase("result")
  }

  function resolveRound(correct: boolean, question: Question, responseTimeMs: number) {
    if (roundEndedRef.current) return
    roundEndedRef.current = true

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    reportAnswer(question.verbId, correct, question.tense)
    totalResponseMsRef.current += responseTimeMs
    answeredRef.current = {
      verbIds: [...answeredRef.current.verbIds, question.verbId],
      correct: answeredRef.current.correct + (correct ? 1 : 0),
      incorrect: answeredRef.current.incorrect + (correct ? 0 : 1),
    }

    let nextLives = lives
    if (correct) {
      const nextCombo = combo + 1
      const fastThresholdMs = roundTimeLimitRef.current * 1000 * FAST_ANSWER_FRACTION
      const points = calculatePoints({ comboCount: combo, responseTimeMs, fastThresholdMs })
      setScore((s) => s + points)
      setCombo(nextCombo)
      setBestStreak((b) => Math.max(b, nextCombo))
      setFeedback("correct")
    } else {
      nextLives = lives - 1
      setLives(nextLives)
      setCombo(0)
      setFeedback("incorrect")
    }

    roundTimeoutRef.current = window.setTimeout(() => {
      if (nextLives <= 0) {
        endGame()
      } else {
        spawnRound(roundIndex + 1)
      }
    }, ROUND_FEEDBACK_MS)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentQuestion || roundEndedRef.current || inputValue.trim() === "") return
    const responseTimeMs = Date.now() - roundStartRef.current
    resolveRound(isCorrectAnswer(inputValue, currentQuestion.correctAnswer), currentQuestion, responseTimeMs)
  }

  // Per-word time bar: requestAnimationFrame with delta time so the pace is framerate-independent.
  useEffect(() => {
    if (phase !== "playing" || !currentQuestion) return
    const question = currentQuestion
    const limit = roundTimeLimitRef.current
    lastTsRef.current = null

    function tick(ts: number) {
      const deltaSec = getDeltaSeconds(ts, lastTsRef)
      const next = Math.max(timeLeftRef.current - deltaSec, 0)
      timeLeftRef.current = next
      applyTimeBarStyle(timeFillRef.current, timeTrackRef.current, (next / limit) * 100)

      if (next <= 0) {
        resolveRound(false, question, limit * 1000)
        return
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, roundIndex, currentQuestion])

  // Autofocus the input on the first round and after every answer.
  useEffect(() => {
    if (phase === "playing" && feedback === null) {
      inputRef.current?.focus()
    }
  }, [phase, currentQuestion, feedback])

  // Clear any pending inter-round timeout on unmount.
  useEffect(() => {
    return () => {
      if (roundTimeoutRef.current !== null) window.clearTimeout(roundTimeoutRef.current)
    }
  }, [])

  if (phase === "setup") {
    return (
      <section className="tr-setup">
        <h1>Type Rush</h1>
        <p className="page-subtitle">Type the correct verb form before the timer runs out.</p>

        <div className="tr-option-group">
          <span className="tr-option-label">Target</span>
          <div className="tr-option-row">
            {TARGETS.map((t) => (
              <button
                key={t.value}
                className={`btn-chunky ${target === t.value ? "violet" : "neutral"}`}
                onClick={() => setTarget(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="tr-option-group">
          <span className="tr-option-label">Difficulty</span>
          <div className="tr-option-row">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.value}
                className={`btn-chunky ${difficulty === d.value ? "violet" : "neutral"}`}
                onClick={() => setDifficulty(d.value)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <button className="btn-chunky violet tr-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "result") {
    const { correct, incorrect } = answeredRef.current
    const total = correct + incorrect
    const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0
    const avgResponseMs = total > 0 ? totalResponseMsRef.current / total : 0

    return (
      <section className="tr-result">
        <h1>Rush Over</h1>
        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-value">{score}</span>
            <span className="stat-label">Score</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{accuracyPct}%</span>
            <span className="stat-label">Accuracy</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{correct}</span>
            <span className="stat-label">Correct</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{incorrect}</span>
            <span className="stat-label">Errors</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{bestStreak}</span>
            <span className="stat-label">Best streak</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{formatSeconds(avgResponseMs)}</span>
            <span className="stat-label">Avg. time</span>
          </div>
        </div>
        <div className="tr-result-actions">
          <button className="btn-chunky violet" onClick={() => setPhase("setup")}>
            Rush again
          </button>
          <Link to="/arcade" className="btn-chunky neutral">
            Back to Arcade
          </Link>
        </div>
      </section>
    )
  }

  if (phase === "playing" && currentQuestion) {
    const answered = feedback !== null
    return (
      <section className="tr-playing">
        <div className="tr-hud">
          <span>Score {score}</span>
          <span>Combo x{combo}</span>
          <span>Round {roundIndex + 1}</span>
        </div>

        <div className="tr-lives" aria-label={`${lives} lives left`}>
          {Array.from({ length: DIFFICULTY_CONFIG[difficulty].startLives }, (_, i) => (
            <span key={i} className={`tr-life-pip${i < lives ? "" : " lost"}`} />
          ))}
        </div>

        <div className="tr-time-track" ref={timeTrackRef}>
          <div className="tr-time-fill" ref={timeFillRef} />
        </div>

        <p className="tr-question">{currentQuestion.prompt}</p>

        <form className="tr-form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            className="tr-input"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={answered}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Type your answer"
          />
          <button className="btn-chunky violet" type="submit" disabled={answered}>
            Submit
          </button>
        </form>

        {feedback && (
          <div className={`tr-feedback ${feedback}`}>
            {feedback === "correct" ? "Correct!" : `Correct answer: ${currentQuestion.correctAnswer}`}
          </div>
        )}
        <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />
      </section>
    )
  }

  return null
}
