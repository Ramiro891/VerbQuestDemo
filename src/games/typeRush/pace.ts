import type { VerbForm } from "../../types/verb"
import { pickRandom } from "../../utils/random"

export type RushDifficulty = "easy" | "medium" | "hard"
export type RushTarget = "past" | "pastParticiple" | "mixed"

export type DifficultyConfig = {
  startLives: number
  startTimeSec: number
  minTimeSec: number
  timeDecrement: number // shaved off the per-word time budget each round survived
}

export const DIFFICULTY_CONFIG: Record<RushDifficulty, DifficultyConfig> = {
  easy: { startLives: 5, startTimeSec: 12, minTimeSec: 5, timeDecrement: 0.3 },
  medium: { startLives: 4, startTimeSec: 9, minTimeSec: 4, timeDecrement: 0.4 },
  hard: { startLives: 3, startTimeSec: 7, minTimeSec: 3, timeDecrement: 0.5 },
}

// "base" is excluded (the prompt already uses verb.base as its subject, e.g. "Past of GO?" —
// asking for the base form of GO makes no sense) and "translation" is excluded structurally by
// generateWritingQuestion's own type. Same reasoning already used for Verb Invaders' Mixed target.
const MIXED_TARGETS: Exclude<VerbForm, "translation" | "base">[] = ["past", "pastParticiple", "thirdPerson", "ingForm"]

export function pickTarget(mode: RushTarget): Exclude<VerbForm, "translation"> {
  if (mode === "past") return "past"
  if (mode === "pastParticiple") return "pastParticiple"
  return pickRandom(MIXED_TARGETS)
}

export function getTimeLimit(roundIndex: number, config: DifficultyConfig): number {
  return Math.max(config.minTimeSec, config.startTimeSec - roundIndex * config.timeDecrement)
}
