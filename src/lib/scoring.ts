const BASE_POINTS = 100
const COMBO_STEP = 0.1
const MAX_COMBO_MULTIPLIER = 3
const FAST_BONUS_MAX = 50

export type ScoringInput = {
  comboCount: number
  responseTimeMs?: number
  fastThresholdMs?: number
}

export function comboMultiplier(comboCount: number): number {
  return Math.min(1 + comboCount * COMBO_STEP, MAX_COMBO_MULTIPLIER)
}

// Continuous speed bonus: full FAST_BONUS_MAX for an instant answer, scaling linearly down to 0
// right at fastThresholdMs (and staying 0 beyond it) — rewards genuinely answering faster, not
// just beating a single cutoff. Exported so a game can show the bonus on its own if it wants to.
export function speedBonus(responseTimeMs: number, fastThresholdMs: number): number {
  if (fastThresholdMs <= 0) return 0
  const fraction = Math.max(0, 1 - responseTimeMs / fastThresholdMs)
  return Math.round(FAST_BONUS_MAX * fraction)
}

export function calculatePoints({ comboCount, responseTimeMs, fastThresholdMs }: ScoringInput): number {
  let points = Math.round(BASE_POINTS * comboMultiplier(comboCount))
  if (responseTimeMs !== undefined && fastThresholdMs !== undefined) {
    points += speedBonus(responseTimeMs, fastThresholdMs)
  }
  return points
}
