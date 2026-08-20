import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./Memory.css"
import { DIFFICULTY_CONFIG, buildDeck, formatElapsed, type MemoryDifficulty, type MemoryMode, type MemoryCard } from "./deck"
import { MEMORY_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5
const RESOLVE_DELAY_MS = 800

type Phase = "setup" | "playing" | "result"

const MODES: { value: MemoryMode; label: string }[] = [
  { value: "basePast", label: "Base ↔ Past" },
  { value: "basePastParticiple", label: "Base ↔ Past Participle" },
  { value: "baseTranslation", label: "Base ↔ Translation" },
  { value: "verbExample", label: "Verb ↔ Example" },
]

const DIFFICULTIES: { value: MemoryDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

export default function Memory() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [mode, setMode] = useState<MemoryMode>("basePast")
  const [difficulty, setDifficulty] = useState<MemoryDifficulty>("easy")

  const [cards, setCards] = useState<MemoryCard[]>([])
  const [flipped, setFlipped] = useState<string[]>([])
  const [matchedPairIds, setMatchedPairIds] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [moves, setMoves] = useState(0)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)

  const resolveTimeoutRef = useRef<number | null>(null)
  const startTimeRef = useRef(0)
  const answeredRef = useRef<{ verbIds: string[]; correct: number; incorrect: number }>({
    verbIds: [],
    correct: 0,
    incorrect: 0,
  })

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    const verbs = pickSessionVerbs(config.pairs)
    const deck = buildDeck(verbs, mode)

    answeredRef.current = { verbIds: [], correct: 0, incorrect: 0 }
    startTimeRef.current = Date.now()
    setCards(deck)
    setFlipped([])
    setMatchedPairIds(new Set())
    setBusy(false)
    setMoves(0)
    setScore(0)
    setCombo(0)
    setElapsedSec(0)
    setFeedback(null)
    setPhase("playing")
  }

  function endGame() {
    const durationMs = Date.now() - startTimeRef.current
    const { verbIds, correct, incorrect } = answeredRef.current
    completeSession({
      gameId: MEMORY_GAME.id,
      verbIds,
      correct,
      incorrect,
      durationMs,
      perfect: incorrect === 0,
    })
    setPhase("result")
  }

  function resolveTurn(cardA: MemoryCard, cardB: MemoryCard) {
    const isMatch = cardA.pairId === cardB.pairId
    setMoves((m) => m + 1)

    if (isMatch) {
      reportAnswer(cardA.pairId, true)
      answeredRef.current = {
        verbIds: [...answeredRef.current.verbIds, cardA.pairId],
        correct: answeredRef.current.correct + 1,
        incorrect: answeredRef.current.incorrect,
      }
      const points = calculatePoints({ comboCount: combo })
      setScore((s) => s + points)
      setCombo((c) => c + 1)
      setFeedback("correct")
    } else {
      reportAnswer(cardA.pairId, false)
      reportAnswer(cardB.pairId, false)
      answeredRef.current = {
        verbIds: [...answeredRef.current.verbIds, cardA.pairId, cardB.pairId],
        correct: answeredRef.current.correct,
        incorrect: answeredRef.current.incorrect + 2,
      }
      setCombo(0)
      setFeedback("incorrect")
    }

    resolveTimeoutRef.current = window.setTimeout(() => {
      if (isMatch) {
        setMatchedPairIds((prev) => {
          const next = new Set(prev)
          next.add(cardA.pairId)
          return next
        })
      }
      setFlipped([])
      setFeedback(null)
      setBusy(false)
    }, RESOLVE_DELAY_MS)
  }

  function handleCardClick(card: MemoryCard) {
    if (busy) return
    if (matchedPairIds.has(card.pairId)) return
    if (flipped.includes(card.id)) return

    if (flipped.length === 0) {
      setFlipped([card.id])
      return
    }

    const firstCard = cards.find((c) => c.id === flipped[0])
    if (!firstCard) return

    setFlipped([flipped[0], card.id])
    setBusy(true)
    resolveTurn(firstCard, card)
  }

  // End the game once every pair on the board has been matched.
  useEffect(() => {
    if (phase !== "playing" || cards.length === 0) return
    if (matchedPairIds.size === cards.length / 2) {
      endGame()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedPairIds, phase, cards.length])

  // Elapsed-time display, ticks once per second while playing.
  useEffect(() => {
    if (phase !== "playing") return
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [phase])

  // Clear any pending flip-back timeout on unmount so it never fires against an unmounted game.
  useEffect(() => {
    return () => {
      if (resolveTimeoutRef.current !== null) window.clearTimeout(resolveTimeoutRef.current)
    }
  }, [])

  if (phase === "setup") {
    return (
      <section className="mem-setup">
        <h1>Memory</h1>
        <p className="page-subtitle">Flip two cards at a time and find every verb pair.</p>

        <div className="mem-option-group">
          <span className="mem-option-label">Pairing</span>
          <div className="mem-option-row">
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

        <div className="mem-option-group">
          <span className="mem-option-label">Difficulty</span>
          <div className="mem-option-row">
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

        <button className="btn-chunky violet mem-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "result") {
    return (
      <section className="mem-result">
        <h1>Board Cleared!</h1>
        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-value">{score}</span>
            <span className="stat-label">Score</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{moves}</span>
            <span className="stat-label">Moves</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{formatElapsed(elapsedSec)}</span>
            <span className="stat-label">Time</span>
          </div>
        </div>
        <div className="mem-result-actions">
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

  const totalPairs = cards.length / 2

  return (
    <section className="mem-playing">
      <div className="mem-hud">
        <span>Score {score}</span>
        <span>Moves {moves}</span>
        <span>{formatElapsed(elapsedSec)}</span>
        <span>Combo x{combo}</span>
      </div>

      <div
        className="mem-board"
        style={{ "--cols": DIFFICULTY_CONFIG[difficulty].columns } as React.CSSProperties}
      >
        {cards.map((card) => {
          const isMatched = matchedPairIds.has(card.pairId)
          const isFlipped = isMatched || flipped.includes(card.id)
          return (
            <button
              key={card.id}
              className={`mem-card${isFlipped ? " flipped" : ""}${isMatched ? " matched" : ""}`}
              onClick={() => handleCardClick(card)}
              disabled={isMatched}
              aria-label={isFlipped ? card.text : "Face-down card"}
            >
              <span className="mem-card-inner">
                <span className="mem-card-face mem-card-back" />
                <span className="mem-card-face mem-card-front">{card.text}</span>
              </span>
            </button>
          )
        })}
      </div>

      <p className="mem-progress">
        {matchedPairIds.size} / {totalPairs} pairs
      </p>

      {feedback && (
        <div className={`mem-feedback ${feedback}`}>{feedback === "correct" ? "Match!" : "Not a pair"}</div>
      )}
      <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />
    </section>
  )
}
