import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import "./WordHunt.css"
import {
  DIFFICULTY_CONFIG,
  buildEntries,
  generatePuzzle,
  type WordHuntMode,
  type WordHuntDifficulty,
  type WordHuntPuzzle,
  type Cell,
} from "./grid"
import { WORD_HUNT_GAME } from "./meta"
import { pickSessionVerbs, reportAnswer, completeSession } from "../../lib/gameSession"
import { calculatePoints } from "../../lib/scoring"
import Confetti from "../../components/Confetti"

const COMBO_CONFETTI_THRESHOLD = 5

type Phase = "setup" | "playing" | "result"

const MODES: { value: WordHuntMode; label: string }[] = [
  { value: "base", label: "Base" },
  { value: "past", label: "Past" },
  { value: "pastParticiple", label: "Past Participle" },
  { value: "mixed", label: "Mixed" },
]

const DIFFICULTIES: { value: WordHuntDifficulty; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
]

function cellKey(cell: Cell): string {
  return `${cell.row}-${cell.col}`
}

function buildStraightPath(anchor: Cell, target: Cell): Cell[] | null {
  const dRow = target.row - anchor.row
  const dCol = target.col - anchor.col
  if (dRow === 0 && dCol === 0) return [anchor]
  if (dRow !== 0 && dCol !== 0 && Math.abs(dRow) !== Math.abs(dCol)) return null

  const steps = Math.max(Math.abs(dRow), Math.abs(dCol))
  const stepRow = Math.sign(dRow)
  const stepCol = Math.sign(dCol)
  const path: Cell[] = []
  for (let i = 0; i <= steps; i++) {
    path.push({ row: anchor.row + stepRow * i, col: anchor.col + stepCol * i })
  }
  return path
}

function cellFromPoint(x: number, y: number): Cell | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null
  const cellEl = el?.closest<HTMLElement>("[data-row]")
  if (!cellEl) return null
  return { row: Number(cellEl.dataset.row), col: Number(cellEl.dataset.col) }
}

export default function WordHunt() {
  const [phase, setPhase] = useState<Phase>("setup")
  const [mode, setMode] = useState<WordHuntMode>("base")
  const [difficulty, setDifficulty] = useState<WordHuntDifficulty>("easy")

  const [puzzle, setPuzzle] = useState<WordHuntPuzzle | null>(null)
  const [foundWords, setFoundWords] = useState<Set<string>>(new Set())
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [selection, setSelection] = useState<Cell[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null)
  const [wrongAttempts, setWrongAttempts] = useState(0)

  const startTimeRef = useRef(0)
  const finishedRef = useRef(false)

  const selectedKeys = useMemo(() => new Set(selection.map(cellKey)), [selection])

  const foundCellKeys = useMemo(() => {
    const set = new Set<string>()
    if (!puzzle) return set
    for (const w of puzzle.words) {
      if (foundWords.has(w.word)) {
        for (const c of w.cells) set.add(cellKey(c))
      }
    }
    return set
  }, [puzzle, foundWords])

  function finishGame(finalFound: Set<string>, finalWrongAttempts: number) {
    if (!puzzle || finishedRef.current) return
    finishedRef.current = true

    const durationMs = Date.now() - startTimeRef.current
    let correct = 0
    let incorrect = 0
    for (const w of puzzle.words) {
      const found = finalFound.has(w.word)
      reportAnswer(w.verbId, found)
      if (found) correct++
      else incorrect++
    }
    const perfect = incorrect === 0 && finalWrongAttempts === 0

    completeSession({
      gameId: WORD_HUNT_GAME.id,
      verbIds: puzzle.words.map((w) => w.verbId),
      correct,
      incorrect,
      durationMs,
      perfect,
    })

    setPhase("result")
  }

  useEffect(() => {
    if (phase !== "playing") return
    if (timeLeft <= 0) {
      finishGame(foundWords, wrongAttempts)
      return
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft])

  function startGame() {
    const config = DIFFICULTY_CONFIG[difficulty]
    const sampleSize = Math.min(100, config.wordCount * 6)
    const verbs = pickSessionVerbs(sampleSize)
    const entries = buildEntries(verbs, mode)
    const generated = generatePuzzle(entries, config)

    finishedRef.current = false
    setPuzzle(generated)
    setFoundWords(new Set())
    setScore(0)
    setCombo(0)
    setWrongAttempts(0)
    setSelection([])
    setTimeLeft(config.timeLimitSec)
    startTimeRef.current = Date.now()
    setPhase("playing")
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const cell = cellFromPoint(e.clientX, e.clientY)
    if (!cell) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // pointer capture is a nice-to-have (keeps drag tracking outside the grid bounds);
      // selection still works via document.elementFromPoint if it's unavailable
    }
    setSelection([cell])
    setIsDragging(true)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging) return
    setSelection((current) => {
      if (current.length === 0) return current
      const target = cellFromPoint(e.clientX, e.clientY)
      if (!target) return current
      const path = buildStraightPath(current[0], target)
      return path ?? current
    })
  }

  function handlePointerUp() {
    if (!isDragging || !puzzle) {
      setIsDragging(false)
      return
    }
    setIsDragging(false)

    if (selection.length >= 2) {
      const letters = selection.map((c) => puzzle.grid[c.row][c.col]).join("")
      const reversed = [...letters].reverse().join("")
      const match = puzzle.words.find((w) => !foundWords.has(w.word) && (w.word === letters || w.word === reversed))

      if (match) {
        const points = calculatePoints({ comboCount: combo })
        const nextFound = new Set(foundWords)
        nextFound.add(match.word)
        setScore((s) => s + points)
        setCombo((c) => c + 1)
        setFoundWords(nextFound)
        setFeedback("correct")

        if (nextFound.size === puzzle.words.length) {
          finishGame(nextFound, wrongAttempts)
        }
      } else {
        setCombo(0)
        setWrongAttempts((n) => n + 1)
        setFeedback("incorrect")
      }
      window.setTimeout(() => setFeedback(null), 500)
    }

    setSelection([])
  }

  if (phase === "setup") {
    return (
      <section className="wh-setup">
        <h1>Word Hunt</h1>
        <p className="page-subtitle">Find the hidden verb forms before time runs out.</p>

        <div className="wh-option-group">
          <span className="wh-option-label">Mode</span>
          <div className="wh-option-row">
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

        <div className="wh-option-group">
          <span className="wh-option-label">Difficulty</span>
          <div className="wh-option-row">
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

        <button className="btn-chunky violet wh-start-btn" onClick={startGame}>
          Start
        </button>
      </section>
    )
  }

  if (phase === "result" && puzzle) {
    const total = puzzle.words.length
    const foundCount = foundWords.size
    return (
      <section className="wh-result">
        <h1>{foundCount === total ? "Puzzle cleared!" : "Time's up"}</h1>
        <div className="stat-grid">
          <div className="stat-card">
            <span className="stat-value">{score}</span>
            <span className="stat-label">Score</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">
              {foundCount} / {total}
            </span>
            <span className="stat-label">Words found</span>
          </div>
        </div>
        <ul className="wh-word-list result">
          {puzzle.words.map((w) => (
            <li key={w.word} className={foundWords.has(w.word) ? "found" : "missed"}>
              {w.word}
            </li>
          ))}
        </ul>
        <div className="wh-result-actions">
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

  if (phase === "playing" && puzzle) {
    return (
      <section className="wh-playing">
        <div className="wh-hud">
          <span>⏱ {timeLeft}s</span>
          <span>Score {score}</span>
          <span>Combo x{combo}</span>
        </div>

        <div
          className="wh-grid"
          style={{ gridTemplateColumns: `repeat(${puzzle.size}, 1fr)` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {puzzle.grid.map((row, r) =>
            row.map((letter, c) => {
              const key = `${r}-${c}`
              const isSelected = selectedKeys.has(key)
              const isFound = foundCellKeys.has(key)
              return (
                <div
                  key={key}
                  data-row={r}
                  data-col={c}
                  className={`wh-cell${isSelected ? " selected" : ""}${isFound ? " found" : ""}`}
                >
                  {letter}
                </div>
              )
            })
          )}
        </div>

        {feedback && <div className={`wh-feedback ${feedback}`}>{feedback === "correct" ? "Found it!" : "Not quite"}</div>}
        <Confetti active={feedback === "correct" && combo >= COMBO_CONFETTI_THRESHOLD} />

        <ul className="wh-word-list">
          {puzzle.words.map((w) => (
            <li key={w.word} className={foundWords.has(w.word) ? "found" : ""}>
              {w.word}
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return null
}
