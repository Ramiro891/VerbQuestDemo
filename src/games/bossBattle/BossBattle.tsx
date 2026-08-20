import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./BossBattle.css"
import { DIFFICULTY_CONFIG, TARGETS, getTimeLimit, getFormatsForPhase, getDistractorPool, type BossDifficulty } from "./boss"
import { BOSS_BATTLE_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import { getDeltaSeconds, applyTimeBarStyle } from "../../lib/gameLoop"
import { isCorrectAnswer } from "../../lib/answerValidation"
import { generateQuestion } from "../../lib/questionEngine"
import type { Verb } from "../../types/verb"
import type { Question } from "../../types/question"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5
const TURN_FEEDBACK_MS = 700
const REFILL_BATCH = 30
const QUEUE_LOW_WATER = 5
const FAST_ANSWER_FRACTION = 0.4

type Phase = "setup" | "playing" | "victory" | "defeat"

const DIFFICULTIES: { value: BossDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

const TARGET_LABELS: Record<string, string> = {
  base: "Base",
  past: "Past",
  pastParticiple: "Past Participle",
  ingForm: "-ing Form",
  thirdPerson: "Third Person",
  translation: "Translation",
  tense: "Tense",
}

export default function BossBattle() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [difficulty, setDifficulty] = useState<BossDifficulty>("easy")

  const [bossHp, setBossHp] = useState(0)
  const [playerHp, setPlayerHp] = useState(0)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestCombo, setBestCombo] = useState(0)
  const [turnIndex, setTurnIndex] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [inputValue, setInputValue] = useState("")
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)

  const queueRef = useRef<Verb[]>([])
  const timeFillRef = useRef<HTMLDivElement | null>(null)
  const timeTrackRef = useRef<HTMLDivElement | null>(null)
  const turnEndedRef = useRef(false)
  const timeLeftRef = useRef(0)
  const roundTimeLimitRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)
  const turnTimeoutRef = useRef<number | null>(null)
  const turnStartRef = useRef(0)
  const startTimeRef = useRef(0)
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

  function spawnTurn(index: number, bossHpAtSpawn: number) {
    const config = DIFFICULTY_CONFIG[difficulty]
    const fraction = bossHpAtSpawn / config.bossMaxHp
    const verb = nextVerb()
    const question = generateQuestion(
      verb,
      { formats: getFormatsForPhase(fraction), targets: TARGETS },
      getDistractorPool(fraction)
    )
    const limit = getTimeLimit(fraction, config)

    turnEndedRef.current = false
    roundTimeLimitRef.current = limit
    timeLeftRef.current = limit
    lastTsRef.current = null
    turnStartRef.current = Date.now()
    applyTimeBarStyle(timeFillRef.current, timeTrackRef.current, 100)

    setCurrentQuestion(question)
    setInputValue("")
    setFeedback(null)
    setTurnIndex(index)
  }

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    queueRef.current = pickSessionVerbs(REFILL_BATCH)
    answeredRef.current = { verbIds: [], correct: 0, incorrect: 0 }
    startTimeRef.current = Date.now()
    setScore(0)
    setCombo(0)
    setBestCombo(0)
    setBossHp(config.bossMaxHp)
    setPlayerHp(config.playerMaxHp)
    setPhase("playing")
    spawnTurn(0, config.bossMaxHp)
  }

  function endGame(outcome: "victory" | "defeat") {
    const durationMs = Date.now() - startTimeRef.current
    const { verbIds, correct, incorrect } = answeredRef.current
    completeSession({
      gameId: BOSS_BATTLE_GAME.id,
      verbIds,
      correct,
      incorrect,
      durationMs,
      perfect: outcome === "victory" && incorrect === 0,
    })
    setPhase(outcome)
  }

  function resolveTurn(correct: boolean, question: Question, responseTimeMs: number) {
    if (turnEndedRef.current) return
    turnEndedRef.current = true

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }

    reportAnswer(question.verbId, correct, question.tense)
    answeredRef.current = {
      verbIds: [...answeredRef.current.verbIds, question.verbId],
      correct: answeredRef.current.correct + (correct ? 1 : 0),
      incorrect: answeredRef.current.incorrect + (correct ? 0 : 1),
    }

    let nextBossHp = bossHp
    let nextPlayerHp = playerHp

    if (correct) {
      const nextCombo = combo + 1
      const fastThresholdMs = roundTimeLimitRef.current * 1000 * FAST_ANSWER_FRACTION
      const points = calculatePoints({ comboCount: combo, responseTimeMs, fastThresholdMs })
      nextBossHp = Math.max(0, bossHp - points)
      setScore((s) => s + points)
      setCombo(nextCombo)
      setBestCombo((b) => Math.max(b, nextCombo))
      setBossHp(nextBossHp)
      setFeedback("correct")
    } else {
      const config = DIFFICULTY_CONFIG[difficulty]
      nextPlayerHp = Math.max(0, playerHp - config.missDamage)
      setPlayerHp(nextPlayerHp)
      setCombo(0)
      setFeedback("incorrect")
    }

    turnTimeoutRef.current = window.setTimeout(() => {
      if (nextBossHp <= 0) {
        endGame("victory")
      } else if (nextPlayerHp <= 0) {
        endGame("defeat")
      } else {
        spawnTurn(turnIndex + 1, nextBossHp)
      }
    }, TURN_FEEDBACK_MS)
  }

  function handleOptionClick(option: string) {
    if (!currentQuestion || turnEndedRef.current) return
    resolveTurn(option === currentQuestion.correctAnswer, currentQuestion, Date.now() - turnStartRef.current)
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!currentQuestion || turnEndedRef.current || inputValue.trim() === "") return
    resolveTurn(isCorrectAnswer(inputValue, currentQuestion.correctAnswer), currentQuestion, Date.now() - turnStartRef.current)
  }

  // Per-question timer bar: requestAnimationFrame with delta time so the pace is framerate-independent.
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
        resolveTurn(false, question, limit * 1000)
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
  }, [phase, turnIndex, currentQuestion])

  // Keyboard controls: digits 1-4 pick an option when the question offers them.
  useEffect(() => {
    if (phase !== "playing") return
    function onKeyDown(e: KeyboardEvent) {
      if (!currentQuestion?.options) return
      const idx = Number(e.key) - 1
      const option = currentQuestion.options[idx]
      if (option) handleOptionClick(option)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentQuestion])

  // Autofocus the text input for typed-answer questions (no options), on spawn and after feedback clears.
  useEffect(() => {
    if (phase === "playing" && feedback === null && currentQuestion && !currentQuestion.options) {
      inputRef.current?.focus()
    }
  }, [phase, currentQuestion, feedback])

  // Clear any pending inter-turn timeout on unmount.
  useEffect(() => {
    return () => {
      if (turnTimeoutRef.current !== null) window.clearTimeout(turnTimeoutRef.current)
    }
  }, [])

  if (phase === "setup") {
    return (
      <section className="bb-setup">
        <h1>Boss Battle</h1>
        <p className="page-subtitle">Mixed questions. Wear down its HP before it wears down yours.</p>

        <div className="bb-option-group">
          <span className="bb-option-label">Difficulty</span>
          <div className="bb-option-row">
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

        <button className="btn-chunky violet bb-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "victory" || phase === "defeat") {
    const { correct, incorrect } = answeredRef.current
    const total = correct + incorrect
    const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0

    return (
      <section className="bb-result">
        <h1>{phase === "victory" ? "Victory!" : "Defeated..."}</h1>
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
            <span className="stat-value">{bestCombo}</span>
            <span className="stat-label">Best combo</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{turnIndex + 1}</span>
            <span className="stat-label">Turns</span>
          </div>
        </div>
        <div className="bb-result-actions">
          <button className="btn-chunky violet" onClick={() => setPhase("setup")}>
            {phase === "victory" ? "Fight again" : "Try again"}
          </button>
          <Link to="/arcade" className="btn-chunky neutral">
            Back to Arcade
          </Link>
        </div>
      </section>
    )
  }

  if (phase === "playing" && currentQuestion) {
    const config = DIFFICULTY_CONFIG[difficulty]
    const bossPercent = (bossHp / config.bossMaxHp) * 100
    const playerPercent = (playerHp / config.playerMaxHp) * 100
    const answered = feedback !== null
    const categoryLabel = TARGET_LABELS[currentQuestion.target] ?? currentQuestion.target

    return (
      <section className="bb-playing">
        <div className="bb-hud">
          <span>Score {score}</span>
          <span>Combo x{combo}</span>
          <span>Turn {turnIndex + 1}</span>
        </div>

        <div className={`bb-bar-block${feedback === "correct" ? " hit" : ""}`}>
          <span className="bb-bar-label boss">Boss</span>
          <div className="bb-bar-track">
            <div className="bb-bar-fill boss" style={{ width: `${bossPercent}%` }} />
          </div>
        </div>

        <div className={`bb-bar-block${feedback === "incorrect" ? " hit" : ""}`}>
          <span className="bb-bar-label player">You</span>
          <div className="bb-bar-track">
            <div className="bb-bar-fill player" style={{ width: `${playerPercent}%` }} />
          </div>
        </div>

        <div className="bb-time-track" ref={timeTrackRef}>
          <div className="bb-time-fill" ref={timeFillRef} />
        </div>

        <p className="bb-category">{categoryLabel}</p>
        <p className="bb-question">{currentQuestion.prompt}</p>

        {currentQuestion.options ? (
          <div className="bb-options">
            {currentQuestion.options.map((opt) => (
              <button key={opt} className="bb-option" onClick={() => handleOptionClick(opt)} disabled={answered}>
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <form className="bb-form" onSubmit={handleTextSubmit}>
            <input
              ref={inputRef}
              className="bb-input"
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
        )}

        {feedback && (
          <div className={`bb-feedback ${feedback}`}>
            {feedback === "correct" ? "Hit!" : `Correct answer: ${currentQuestion.correctAnswer}`}
          </div>
        )}
        <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />
      </section>
    )
  }

  return null
}
