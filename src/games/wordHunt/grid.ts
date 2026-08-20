import type { Verb, VerbForm } from "../../types/verb"
import { pickRandom } from "../../utils/random"

export type WordHuntMode = "base" | "past" | "pastParticiple" | "mixed"
export type WordHuntDifficulty = "easy" | "medium" | "hard"

export type Direction = { dRow: number; dCol: number }

const ALL_DIRECTIONS: Direction[] = [
  { dRow: 0, dCol: 1 }, // right
  { dRow: 1, dCol: 0 }, // down
  { dRow: 1, dCol: 1 }, // down-right
  { dRow: 1, dCol: -1 }, // down-left
  { dRow: 0, dCol: -1 }, // left
  { dRow: -1, dCol: 0 }, // up
  { dRow: -1, dCol: 1 }, // up-right
  { dRow: -1, dCol: -1 }, // up-left
]

export type DifficultyConfig = {
  gridSize: number
  wordCount: number
  directions: Direction[]
  allowReversed: boolean
  useWordLettersAsFiller: boolean
  timeLimitSec: number
}

export const DIFFICULTY_CONFIG: Record<WordHuntDifficulty, DifficultyConfig> = {
  easy: {
    gridSize: 8,
    wordCount: 5,
    directions: ALL_DIRECTIONS.slice(0, 2),
    allowReversed: false,
    useWordLettersAsFiller: false,
    timeLimitSec: 90,
  },
  medium: {
    gridSize: 10,
    wordCount: 7,
    directions: ALL_DIRECTIONS.slice(0, 4),
    allowReversed: true,
    useWordLettersAsFiller: true,
    timeLimitSec: 120,
  },
  hard: {
    gridSize: 13,
    wordCount: 10,
    directions: ALL_DIRECTIONS,
    allowReversed: true,
    useWordLettersAsFiller: true,
    timeLimitSec: 150,
  },
}

export type WordEntry = { word: string; verbId: string; form: VerbForm }

const MODE_FORMS: Record<Exclude<WordHuntMode, "mixed">, VerbForm> = {
  base: "base",
  past: "past",
  pastParticiple: "pastParticiple",
}

const MIXED_FORMS: VerbForm[] = ["base", "past", "pastParticiple"]

export function buildEntries(verbs: Verb[], mode: WordHuntMode): WordEntry[] {
  const entries: WordEntry[] = []
  const seenWords = new Set<string>()

  for (const verb of verbs) {
    const form = mode === "mixed" ? pickRandom(MIXED_FORMS) : MODE_FORMS[mode]
    const raw = verb[form]
    const word = raw.toUpperCase()
    if (!/^[A-Z]+$/.test(word) || seenWords.has(word)) continue
    seenWords.add(word)
    entries.push({ word, verbId: verb.id, form })
  }

  return entries
}

export type Cell = { row: number; col: number }

export type PlacedWord = {
  word: string
  verbId: string
  form: VerbForm
  cells: Cell[]
}

export type WordHuntPuzzle = {
  grid: string[][]
  words: PlacedWord[]
  size: number
}

function computeCells(startRow: number, startCol: number, dir: Direction, length: number, size: number): Cell[] | null {
  const cells: Cell[] = []
  for (let i = 0; i < length; i++) {
    const row = startRow + dir.dRow * i
    const col = startCol + dir.dCol * i
    if (row < 0 || row >= size || col < 0 || col >= size) return null
    cells.push({ row, col })
  }
  return cells
}

function canPlace(grid: (string | null)[][], cells: Cell[], chars: string[]): boolean {
  return cells.every((cell, i) => {
    const existing = grid[cell.row][cell.col]
    return existing === null || existing === chars[i]
  })
}

function tryPlaceWord(grid: (string | null)[][], word: string, config: DifficultyConfig, attempts = 200): Cell[] | null {
  for (let i = 0; i < attempts; i++) {
    const dir = pickRandom(config.directions)
    const reversed = config.allowReversed && Math.random() < 0.5
    const chars = reversed ? [...word].reverse() : [...word]
    const startRow = Math.floor(Math.random() * config.gridSize)
    const startCol = Math.floor(Math.random() * config.gridSize)
    const cells = computeCells(startRow, startCol, dir, chars.length, config.gridSize)
    if (!cells) continue
    if (canPlace(grid, cells, chars)) {
      cells.forEach((cell, idx) => {
        grid[cell.row][cell.col] = chars[idx]
      })
      return cells
    }
  }
  return null
}

function fillEmptyCells(grid: (string | null)[][], placed: PlacedWord[], useWordLettersAsFiller: boolean): void {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
  const wordLetters = useWordLettersAsFiller ? placed.flatMap((p) => p.word.split("")) : []
  const pool = wordLetters.length > 0 ? wordLetters : alphabet

  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid.length; col++) {
      if (grid[row][col] === null) {
        grid[row][col] = pickRandom(pool)
      }
    }
  }
}

export function generatePuzzle(entries: WordEntry[], config: DifficultyConfig): WordHuntPuzzle {
  const size = config.gridSize
  const grid: (string | null)[][] = Array.from({ length: size }, () => Array<string | null>(size).fill(null))
  const placed: PlacedWord[] = []

  const selected = entries.filter((e) => e.word.length <= size).slice(0, config.wordCount)
  const placementOrder = [...selected].sort((a, b) => b.word.length - a.word.length)

  for (const entry of placementOrder) {
    const cells = tryPlaceWord(grid, entry.word, config)
    if (cells) {
      placed.push({ word: entry.word, verbId: entry.verbId, form: entry.form, cells })
    }
  }

  fillEmptyCells(grid, placed, config.useWordLettersAsFiller)

  return {
    grid: grid.map((row) => row.map((cell) => cell ?? "")),
    words: placed,
    size,
  }
}
