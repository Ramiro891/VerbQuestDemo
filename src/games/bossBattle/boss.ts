import type { Verb, VerbForm } from "../../types/verb"
import type { QuestionFormat } from "../../types/question"
import { VERBS } from "../../data/verbs"

// "base" excluded: every prompt generateQuestion can build uses verb.base as its subject (e.g.
// `Past of "GO"?`, `___ (go)`), so a target of "base" would ask "base form of GO?" with the
// answer being the same word already shown — same exclusion Verb Invaders/Verb Duel/Type Rush
// already apply for their own generators, reused here for generateQuestion's `targets` option.
export const TARGETS: VerbForm[] = ["past", "pastParticiple", "ingForm", "thirdPerson", "translation"]

export type BossDifficulty = "easy" | "medium" | "hard"

export type DifficultyConfig = {
  bossMaxHp: number
  playerMaxHp: number
  missDamage: number // player HP lost per wrong/timeout answer
  startTimeSec: number // time budget per question while the boss is at full HP
  minTimeSec: number // time budget once the boss is almost defeated
}

export const DIFFICULTY_CONFIG: Record<BossDifficulty, DifficultyConfig> = {
  easy: { bossMaxHp: 500, playerMaxHp: 100, missDamage: 15, startTimeSec: 14, minTimeSec: 7 },
  medium: { bossMaxHp: 700, playerMaxHp: 100, missDamage: 20, startTimeSec: 11, minTimeSec: 5.5 },
  hard: { bossMaxHp: 900, playerMaxHp: 100, missDamage: 25, startTimeSec: 9, minTimeSec: 4 },
}

// Time tightens linearly as the boss's HP drops from full (fraction 1) to defeated (fraction 0).
export function getTimeLimit(bossHpFraction: number, config: DifficultyConfig): number {
  return config.minTimeSec + (config.startTimeSec - config.minTimeSec) * bossHpFraction
}

// Question formats widen as the fight goes on: early turns stay in recognition formats
// (multiple choice / tense ID), later turns add typed-answer formats (writing / contextual —
// no options, harder to bluff). This is the "mixed" pool questionEngine.generateQuestion already
// supports via its `formats` option — Boss Battle just picks which subset is in play right now,
// it does not add any new generator.
export function getFormatsForPhase(bossHpFraction: number): QuestionFormat[] {
  if (bossHpFraction > 0.66) return ["multipleChoice", "tenseIdentification"]
  if (bossHpFraction > 0.33) return ["multipleChoice", "tenseIdentification", "fillInBlank", "sentenceCompletion"]
  return ["multipleChoice", "fillInBlank", "sentenceCompletion", "writing", "contextual"]
}

// Same distractor-pool-narrowing pattern already used by Verb Duel (there keyed by round index,
// here by boss HP fraction): early turns exclude "hard" verbs from the distractor pool, late
// turns exclude "easy" ones, so wrong options get harder to tell apart as the fight escalates.
export function getDistractorPool(bossHpFraction: number): Verb[] {
  if (bossHpFraction > 0.66) return VERBS.filter((v) => v.difficulty !== "hard")
  if (bossHpFraction > 0.33) return VERBS
  return VERBS.filter((v) => v.difficulty !== "easy")
}
