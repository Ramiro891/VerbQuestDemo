import type { Verb, VerbForm } from "../../types/verb"
import { VERBS } from "../../data/verbs"
import { pickRandom } from "../../utils/random"

export type DuelDifficulty = "easy" | "medium" | "hard"
export type DuelTarget = "past" | "pastParticiple" | "mixed"

export type DifficultyConfig = {
  startLives: number
  startTimeSec: number
  minTimeSec: number
  timeDecrement: number // shaved off the per-question time budget each round survived
}

export const DIFFICULTY_CONFIG: Record<DuelDifficulty, DifficultyConfig> = {
  easy: { startLives: 5, startTimeSec: 10, minTimeSec: 4, timeDecrement: 0.3 },
  medium: { startLives: 4, startTimeSec: 8, minTimeSec: 3, timeDecrement: 0.35 },
  hard: { startLives: 3, startTimeSec: 6, minTimeSec: 2.5, timeDecrement: 0.4 },
}

// "base" excluded (the prompt uses verb.base as its subject) and "translation" is excluded
// structurally by generateMultipleChoiceQuestion not being asked for it here — same reasoning
// already used for Verb Invaders' and Type Rush's Mixed target.
const MIXED_TARGETS: VerbForm[] = ["past", "pastParticiple", "thirdPerson", "ingForm"]

export function pickTarget(mode: DuelTarget): VerbForm {
  if (mode === "past") return "past"
  if (mode === "pastParticiple") return "pastParticiple"
  return pickRandom(MIXED_TARGETS)
}

export function getTimeLimit(roundIndex: number, config: DifficultyConfig): number {
  return Math.max(config.minTimeSec, config.startTimeSec - roundIndex * config.timeDecrement)
}

// Distractors get progressively less forgiving as the run goes on. Early rounds draw wrong
// options only from easy/medium verbs (clearly different from the answer); later rounds draw
// from medium/hard verbs only (more irregular forms — easier to mistake for the correct one).
// This reuses generateMultipleChoiceQuestion's existing `pool` parameter, it doesn't touch or
// duplicate the question engine's own distractor-picking logic.
export function getDistractorPool(roundIndex: number): Verb[] {
  if (roundIndex < 5) return VERBS.filter((v) => v.difficulty !== "hard")
  if (roundIndex < 10) return VERBS
  return VERBS.filter((v) => v.difficulty !== "easy")
}
