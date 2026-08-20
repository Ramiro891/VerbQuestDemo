import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./VerbInvaders.css"
import { DIFFICULTY_CONFIG, pickTarget, getSpeed, type InvadersDifficulty, type InvadersMode } from "./invaders"
import { VERB_INVADERS_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import { getDeltaSeconds } from "../../lib/gameLoop"
import { generateMultipleChoiceQuestion } from "../../lib/questionEngine"
import { VERBS } from "../../data/verbs"
import type { Verb } from "../../types/verb"
import type { Question } from "../../types/question"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5

type Phase = "setup" | "playing" | "result"

const MODES: { value: InvadersMode; label: string }[] = [
  { value: "past", label: "Past" },
  { value: "pastParticiple", label: "Past Participle" },
  { value: "mixed", label: "Mixed" },
]

const DIFFICULTIES: { value: InvadersDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

const LANE_COUNT = 4
const WAVE_FEEDBACK_MS = 450
const REFILL_BATCH = 30
const QUEUE_LOW_WATER = 5
const CAPSULE_MAX_Y = 90

function laneLeftPercent(index: number): number {
  return (index + 0.5) * (100 / LANE_COUNT)
}

function displayText(question: Question, option: string): string {
  return question.target === "translation" ? option : option.toUpperCase()
}

export default function VerbInvaders() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [mode, setMode] = useState<InvadersMode>("mixed")
  const [difficulty, setDifficulty] = useState<InvadersDifficulty>("easy")

  const [lives, setLives] = useState(0)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [waveIndex, setWaveIndex] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)

  const queueRef = useRef<Verb[]>([])
  const capsuleRowRef = useRef<HTMLDivElement | null>(null)
  const waveEndedRef = useRef(false)
  const waveYRef = useRef(0)
  const waveTimeoutRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)
  const startTimeRef = useRef(0)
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

  function spawnWave(index: number) {
    const verb = nextVerb()
    const target = pickTarget(mode)
    const question = generateMultipleChoiceQuestion(verb, target, VERBS)
    waveEndedRef.current = false
    waveYRef.current = 0
    if (capsuleRowRef.current) capsuleRowRef.current.style.top = "0%"
    setCurrentQuestion(question)
    setFeedback(null)
    setWaveIndex(index)
  }

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    queueRef.current = pickSessionVerbs(REFILL_BATCH)
    answeredRef.current = { verbIds: [], correct: 0, incorrect: 0 }
    startTimeRef.current = Date.now()
    setScore(0)
    setCombo(0)
    setLives(config.startLives)
    setPhase("playing")
    spawnWave(0)
  }

  function endGame() {
    const durationMs = Date.now() - startTimeRef.current
    const { verbIds, correct, incorrect } = answeredRef.current
    completeSession({
      gameId: VERB_INVADERS_GAME.id,
      verbIds,
      correct,
      incorrect,
      durationMs,
      perfect: incorrect === 0 && correct > 0,
    })
    setPhase("result")
  }

  function resolveWave(correct: boolean, verbId: string, tense: Question["tense"]) {
    if (waveEndedRef.current) return
    waveEndedRef.current = true

    reportAnswer(verbId, correct, tense)
    answeredRef.current = {
      verbIds: [...answeredRef.current.verbIds, verbId],
      correct: answeredRef.current.correct + (correct ? 1 : 0),
      incorrect: answeredRef.current.incorrect + (correct ? 0 : 1),
    }

    let nextLives = lives
    if (correct) {
      const points = calculatePoints({ comboCount: combo })
      setScore((s) => s + points)
      setCombo((c) => c + 1)
      setFeedback("correct")
    } else {
      nextLives = lives - 1
      setLives(nextLives)
      setCombo(0)
      setFeedback("incorrect")
    }

    waveTimeoutRef.current = window.setTimeout(() => {
      if (nextLives <= 0) {
        endGame()
      } else {
        spawnWave(waveIndex + 1)
      }
    }, WAVE_FEEDBACK_MS)
  }

  function handleAnswerClick(option: string) {
    if (!currentQuestion) return
    resolveWave(option === currentQuestion.correctAnswer, currentQuestion.verbId, currentQuestion.tense)
  }

  // Descent loop: requestAnimationFrame with delta time so speed is framerate-independent.
  useEffect(() => {
    if (phase !== "playing" || !currentQuestion) return
    const question = currentQuestion
    const config = DIFFICULTY_CONFIG[difficulty]
    const speed = getSpeed(waveIndex, config)
    lastTsRef.current = null
    waveYRef.current = 0

    function tick(ts: number) {
      const deltaSec = getDeltaSeconds(ts, lastTsRef)

      const next = Math.min(waveYRef.current + speed * deltaSec, 100)
      waveYRef.current = next
      if (capsuleRowRef.current) capsuleRowRef.current.style.top = `${Math.min(next, CAPSULE_MAX_Y)}%`

      if (next >= 100) {
        resolveWave(false, question.verbId, question.tense)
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
  }, [phase, waveIndex, currentQuestion])

  // Keyboard controls: digits 1-4 fire at the matching lane.
  useEffect(() => {
    if (phase !== "playing") return
    function onKeyDown(e: KeyboardEvent) {
      const idx = Number(e.key) - 1
      const option = currentQuestion?.options?.[idx]
      if (option) handleAnswerClick(option)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentQuestion])

  // Clear any pending inter-wave timeout on unmount.
  useEffect(() => {
    return () => {
      if (waveTimeoutRef.current !== null) window.clearTimeout(waveTimeoutRef.current)
    }
  }, [])

  if (phase === "setup") {
    return (
      <section className="vi-setup">
        <h1>Verb Invaders</h1>
        <p className="page-subtitle">Shoot the correct answer before it lands.</p>

        <div className="vi-option-group">
          <span className="vi-option-label">Target</span>
          <div className="vi-option-row">
            {MODES.map((m) => (
              <button
                key={m.value}
                className={`btn-chunky ${mode === m.value ? "violet" : "neutral"}`}
                onClick={() => setMode(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="vi-option-group">
          <span className="vi-option-label">Difficulty</span>
          <div className="vi-option-row">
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

        <button className="btn-chunky violet vi-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "result") {
    const { correct, incorrect } = answeredRef.current
    const total = correct + incorrect
    return (
      <section className="vi-result">
        <h1>Game Over</h1>
        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-value">{score}</span>
            <span className="stat-label">Score</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">
              {correct} / {total}
            </span>
            <span className="stat-label">Correct</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{waveIndex + 1}</span>
            <span className="stat-label">Waves survived</span>
          </div>
        </div>
        <div className="vi-result-actions">
          <button className="btn-chunky violet" onClick={() => setPhase("setup")}>
            Play again
          </button>
          <Link to="/arcade" className="btn-chunky neutral">
            Back to Arcade
          </Link>
        </div>
      </section>
    )
  }

  if (phase === "playing" && currentQuestion) {
    return (
      <section className="vi-playing">
        <div className="vi-hud">
          <span>Score {score}</span>
          <span>Combo x{combo}</span>
          <span>Wave {waveIndex + 1}</span>
        </div>

        <div className="vi-lives" aria-label={`${lives} lives left`}>
          {Array.from({ length: DIFFICULTY_CONFIG[difficulty].startLives }, (_, i) => (
            <span key={i} className={`vi-life-pip${i < lives ? "" : " lost"}`} />
          ))}
        </div>

        <p className="vi-question">{currentQuestion.prompt}</p>

        <div className="vi-arena">
          <div className="vi-capsule-row" ref={capsuleRowRef}>
            {currentQuestion.options?.map((opt, i) => (
              <button
                key={opt}
                className="vi-capsule"
                style={{ left: `${laneLeftPercent(i)}%` }}
                onClick={() => handleAnswerClick(opt)}
              >
                {displayText(currentQuestion, opt)}
              </button>
            ))}
          </div>
          <div className="vi-cannon" />
        </div>

        {feedback && <div className={`vi-feedback ${feedback}`}>{feedback === "correct" ? "Hit!" : "Missed!"}</div>}
        <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />
      </section>
    )
  }

  return null
}
