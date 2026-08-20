import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./VerbRunner.css"
import { DIFFICULTY_CONFIG, RUNNER_Y, getSpeed, buildRunnerQuestion, type RunnerDifficulty } from "./runner"
import { VERB_RUNNER_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import { getDeltaSeconds } from "../../lib/gameLoop"
import type { Verb } from "../../types/verb"
import type { Question } from "../../types/question"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5

type Phase = "setup" | "playing" | "result"

const DIFFICULTIES: { value: RunnerDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

const OBSTACLE_FEEDBACK_MS = 450
const REFILL_BATCH = 30
const QUEUE_LOW_WATER = 5

function laneLeftPercent(index: number, laneCount: number): number {
  return (index + 0.5) * (100 / laneCount)
}

export default function VerbRunner() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [difficulty, setDifficulty] = useState<RunnerDifficulty>("easy")

  const [lives, setLives] = useState(0)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [obstacleIndex, setObstacleIndex] = useState(0)
  const [laneIndex, setLaneIndex] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null)
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)

  const queueRef = useRef<Verb[]>([])
  const gateRef = useRef<HTMLDivElement | null>(null)
  const obstacleEndedRef = useRef(false)
  const progressYRef = useRef(0)
  const laneIndexRef = useRef(0)
  const obstacleTimeoutRef = useRef<number | null>(null)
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

  function selectLane(index: number) {
    laneIndexRef.current = index
    setLaneIndex(index)
  }

  function spawnObstacle(index: number) {
    const verb = nextVerb()
    const question = buildRunnerQuestion(verb)
    const lanes = question.options?.length ?? 1
    const clampedLane = Math.min(laneIndexRef.current, lanes - 1)

    obstacleEndedRef.current = false
    progressYRef.current = 0
    if (gateRef.current) gateRef.current.style.top = "0%"
    setCurrentQuestion(question)
    setFeedback(null)
    setObstacleIndex(index)
    laneIndexRef.current = clampedLane
    setLaneIndex(clampedLane)
  }

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    queueRef.current = pickSessionVerbs(REFILL_BATCH)
    answeredRef.current = { verbIds: [], correct: 0, incorrect: 0 }
    startTimeRef.current = Date.now()
    setScore(0)
    setCombo(0)
    setLives(config.startLives)
    laneIndexRef.current = 0
    setLaneIndex(0)
    setPhase("playing")
    spawnObstacle(0)
  }

  function endGame() {
    const durationMs = Date.now() - startTimeRef.current
    const { verbIds, correct, incorrect } = answeredRef.current
    completeSession({
      gameId: VERB_RUNNER_GAME.id,
      verbIds,
      correct,
      incorrect,
      durationMs,
      perfect: incorrect === 0 && correct > 0,
    })
    setPhase("result")
  }

  function resolveObstacle(correct: boolean, verbId: string, tense: Question["tense"]) {
    if (obstacleEndedRef.current) return
    obstacleEndedRef.current = true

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

    obstacleTimeoutRef.current = window.setTimeout(() => {
      if (nextLives <= 0) {
        endGame()
      } else {
        spawnObstacle(obstacleIndex + 1)
      }
    }, OBSTACLE_FEEDBACK_MS)
  }

  // Approach loop: requestAnimationFrame with delta time so speed is framerate-independent.
  useEffect(() => {
    if (phase !== "playing" || !currentQuestion) return
    const question = currentQuestion
    const config = DIFFICULTY_CONFIG[difficulty]
    const speed = getSpeed(obstacleIndex, config)
    lastTsRef.current = null
    progressYRef.current = 0

    function tick(ts: number) {
      const deltaSec = getDeltaSeconds(ts, lastTsRef)

      const next = Math.min(progressYRef.current + speed * deltaSec, RUNNER_Y)
      progressYRef.current = next
      if (gateRef.current) gateRef.current.style.top = `${next}%`

      if (next >= RUNNER_Y) {
        const chosen = question.options?.[laneIndexRef.current]
        resolveObstacle(chosen === question.correctAnswer, question.verbId, question.tense)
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
  }, [phase, obstacleIndex, currentQuestion])

  // Keyboard controls: arrow keys / A-D switch lanes.
  useEffect(() => {
    if (phase !== "playing") return
    function onKeyDown(e: KeyboardEvent) {
      const lanes = currentQuestion?.options?.length ?? 0
      if (lanes === 0) return
      const key = e.key.toLowerCase()
      if (key === "arrowleft" || key === "a") {
        selectLane(Math.max(0, laneIndexRef.current - 1))
      } else if (key === "arrowright" || key === "d") {
        selectLane(Math.min(lanes - 1, laneIndexRef.current + 1))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentQuestion])

  // Clear any pending inter-obstacle timeout on unmount.
  useEffect(() => {
    return () => {
      if (obstacleTimeoutRef.current !== null) window.clearTimeout(obstacleTimeoutRef.current)
    }
  }, [])

  if (phase === "setup") {
    return (
      <section className="vr-setup">
        <h1>Verb Runner</h1>
        <p className="page-subtitle">Steer into the correct lane before the gate hits.</p>

        <div className="vr-option-group">
          <span className="vr-option-label">Difficulty</span>
          <div className="vr-option-row">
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

        <button className="btn-chunky violet vr-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "result") {
    const { correct, incorrect } = answeredRef.current
    const total = correct + incorrect
    return (
      <section className="vr-result">
        <h1>Run Over</h1>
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
            <span className="stat-value">{obstacleIndex + 1}</span>
            <span className="stat-label">Gates survived</span>
          </div>
        </div>
        <div className="vr-result-actions">
          <button className="btn-chunky violet" onClick={() => setPhase("setup")}>
            Run again
          </button>
          <Link to="/arcade" className="btn-chunky neutral">
            Back to Arcade
          </Link>
        </div>
      </section>
    )
  }

  if (phase === "playing" && currentQuestion) {
    const lanes = currentQuestion.options?.length ?? 1
    return (
      <section className="vr-playing">
        <div className="vr-hud">
          <span>Score {score}</span>
          <span>Combo x{combo}</span>
          <span>Gate {obstacleIndex + 1}</span>
        </div>

        <div className="vr-lives" aria-label={`${lives} lives left`}>
          {Array.from({ length: DIFFICULTY_CONFIG[difficulty].startLives }, (_, i) => (
            <span key={i} className={`vr-life-pip${i < lives ? "" : " lost"}`} />
          ))}
        </div>

        <p className="vr-question">{currentQuestion.prompt}</p>

        <div className="vr-track">
          {currentQuestion.options?.map((opt, i) => (
            <button
              key={opt}
              className="vr-lane"
              style={{ left: `${(i * 100) / lanes}%`, width: `${100 / lanes}%` }}
              onClick={() => selectLane(i)}
              aria-label={`Switch to lane ${opt}`}
            >
              <span className="vr-lane-label">{opt.toUpperCase()}</span>
            </button>
          ))}

          <div className="vr-gate" ref={gateRef} />

          <div
            className="vr-runner"
            style={{ left: `${laneLeftPercent(laneIndex, lanes)}%`, top: `${RUNNER_Y}%` }}
          />
        </div>

        {feedback && (
          <div className={`vr-feedback ${feedback}`}>{feedback === "correct" ? "Nice run!" : "Crash!"}</div>
        )}
        <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />
      </section>
    )
  }

  return null
}
