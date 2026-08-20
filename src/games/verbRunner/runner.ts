import { generateFillInBlankQuestion, generateMultipleChoiceQuestion } from "../../lib/questionEngine"
import { VERBS } from "../../data/verbs"
import type { Verb } from "../../types/verb"
import type { Question } from "../../types/question"

export type RunnerDifficulty = "easy" | "medium" | "hard"

export type DifficultyConfig = {
  startLives: number
  baseSpeed: number // % of track height per second
  speedIncrement: number // added to speed per obstacle survived
  maxSpeed: number
}

export const DIFFICULTY_CONFIG: Record<RunnerDifficulty, DifficultyConfig> = {
  easy: { startLives: 5, baseSpeed: 7, speedIncrement: 0.4, maxSpeed: 24 },
  medium: { startLives: 4, baseSpeed: 10, speedIncrement: 0.6, maxSpeed: 32 },
  hard: { startLives: 3, baseSpeed: 13, speedIncrement: 0.8, maxSpeed: 40 },
}

// Row (percent of track height) where the gate meets the runner.
export const RUNNER_Y = 82

export function getSpeed(obstacleIndex: number, config: DifficultyConfig): number {
  return Math.min(config.baseSpeed + obstacleIndex * config.speedIncrement, config.maxSpeed)
}

// Sentence-completion is the natural fit for lane labels ("I have ___ my homework." -> DO / DID / DONE).
// Falls back to a plain multiple-choice past-tense question on the rare verb whose example sentences
// don't contain a recognizable form for blanking.
export function buildRunnerQuestion(verb: Verb): Question {
  return generateFillInBlankQuestion(verb, VERBS) ?? generateMultipleChoiceQuestion(verb, "past", VERBS)
}
