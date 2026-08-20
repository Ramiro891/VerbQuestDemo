import type { Verb } from "../../types/verb"
import { shuffle } from "../../utils/random"

export type MemoryDifficulty = "easy" | "medium" | "hard"
export type MemoryMode = "basePast" | "basePastParticiple" | "baseTranslation" | "verbExample"

export type DifficultyConfig = {
  pairs: number
  columns: number
}

export const DIFFICULTY_CONFIG: Record<MemoryDifficulty, DifficultyConfig> = {
  easy: { pairs: 6, columns: 4 },
  medium: { pairs: 8, columns: 4 },
  hard: { pairs: 10, columns: 5 },
}

export type MemoryCard = {
  id: string
  pairId: string
  text: string
}

function pairText(verb: Verb, mode: MemoryMode): string {
  switch (mode) {
    case "basePast":
      return verb.past
    case "basePastParticiple":
      return verb.pastParticiple
    case "baseTranslation":
      return verb.translation
    case "verbExample":
      return verb.exampleSentences[0]
  }
}

// One pair per verb, so a match/mismatch always reports against a single, real verbId —
// matching is decided by pairId, never by comparing displayed text.
export function buildDeck(verbs: Verb[], mode: MemoryMode): MemoryCard[] {
  const cards: MemoryCard[] = []
  for (const verb of verbs) {
    cards.push({ id: `${verb.id}-base`, pairId: verb.id, text: verb.base })
    cards.push({ id: `${verb.id}-pair`, pairId: verb.id, text: pairText(verb, mode) })
  }
  return shuffle(cards)
}

export function formatElapsed(totalSec: number): string {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}
