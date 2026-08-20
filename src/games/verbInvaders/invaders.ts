import type { VerbForm } from "../../types/verb"
import { pickRandom } from "../../utils/random"

export type InvadersDifficulty = "easy" | "medium" | "hard"
export type InvadersMode = "past" | "pastParticiple" | "mixed"

export type DifficultyConfig = {
  startLives: number
  baseSpeed: number // % of play-area height per second
  speedIncrement: number // added to speed per wave survived
  maxSpeed: number
}

export const DIFFICULTY_CONFIG: Record<InvadersDifficulty, DifficultyConfig> = {
  easy: { startLives: 5, baseSpeed: 6, speedIncrement: 0.35, maxSpeed: 22 },
  medium: { startLives: 4, baseSpeed: 9, speedIncrement: 0.55, maxSpeed: 30 },
  hard: { startLives: 3, baseSpeed: 12, speedIncrement: 0.75, maxSpeed: 38 },
}

const MIXED_TARGETS: VerbForm[] = ["past", "pastParticiple", "thirdPerson", "ingForm", "translation"]

export function pickTarget(mode: InvadersMode): VerbForm {
  if (mode === "past") return "past"
  if (mode === "pastParticiple") return "pastParticiple"
  return pickRandom(MIXED_TARGETS)
}

export function getSpeed(waveIndex: number, config: DifficultyConfig): number {
  return Math.min(config.baseSpeed + waveIndex * config.speedIncrement, config.maxSpeed)
}
