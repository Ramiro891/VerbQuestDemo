import type { LevelInfo, XpEventType } from "../types"

export const XP_REWARDS: Record<XpEventType, number> = {
  correctAnswer: 10,
  fastAnswer: 5,
  perfectStreak: 20,
  completeSession: 30,
  dailyChallenge: 50,
}

export const LEVELS: LevelInfo[] = [
  { level: 1, name: "Rookie", minXp: 0 },
  { level: 2, name: "Learner", minXp: 200 },
  { level: 3, name: "Explorer", minXp: 600 },
  { level: 4, name: "Challenger", minXp: 1400 },
  { level: 5, name: "Verb Master", minXp: 3000 },
]

export function getLevelForXp(xp: number): LevelInfo {
  let current = LEVELS[0]
  for (const level of LEVELS) {
    if (xp >= level.minXp) current = level
  }
  return current
}

export function xpToNextLevel(xp: number): { next: LevelInfo | null; remaining: number } {
  const currentIndex = LEVELS.findIndex((l) => l.level === getLevelForXp(xp).level)
  const next = LEVELS[currentIndex + 1] ?? null
  return { next, remaining: next ? next.minXp - xp : 0 }
}
