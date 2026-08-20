import type { TenseId } from "./tense"

export type XpEventType =
  | "correctAnswer"
  | "fastAnswer"
  | "perfectStreak"
  | "completeSession"
  | "dailyChallenge"

export type PlayerProgress = {
  xp: number
  level: number
  currentStreak: number
  longestStreak: number
  lastActiveDate: string | null
  gamesPlayed: Record<string, number>
  sessionsCompleted: number
}

export type LevelInfo = {
  level: number
  name: string
  minXp: number
}

export type SessionResult = {
  gameId: string
  verbIds: string[]
  correct: number
  incorrect: number
  xpEarned: number
  durationMs: number
  completedAt: string
}

export type TenseStats = Partial<Record<TenseId, { correct: number; incorrect: number }>>
