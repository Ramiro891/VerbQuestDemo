import type { VerbMastery, MasteryLevel } from "../types"
import { computeNextReview } from "./spacedRepetition"

export function createInitialMastery(verbId: string): VerbMastery {
  return {
    verbId,
    correctAnswers: 0,
    incorrectAnswers: 0,
    accuracy: 0,
    streak: 0,
    mastery: 0,
    lastPracticed: null,
    nextReview: null,
  }
}

function masteryGain(streak: number): number {
  if (streak >= 5) return 12
  if (streak >= 3) return 9
  return 6
}

export function recordAnswer(record: VerbMastery, correct: boolean, now: Date = new Date()): VerbMastery {
  const correctAnswers = record.correctAnswers + (correct ? 1 : 0)
  const incorrectAnswers = record.incorrectAnswers + (correct ? 0 : 1)
  const total = correctAnswers + incorrectAnswers
  const accuracy = total > 0 ? Math.round((correctAnswers / total) * 100) : 0
  const streak = correct ? record.streak + 1 : 0
  const mastery = correct
    ? Math.min(100, record.mastery + masteryGain(streak))
    : Math.max(0, record.mastery - 15)

  const updated: VerbMastery = {
    ...record,
    correctAnswers,
    incorrectAnswers,
    accuracy,
    streak,
    mastery,
    lastPracticed: now.toISOString(),
  }

  return { ...updated, nextReview: computeNextReview(updated, correct, now) }
}

export function getMasteryLevel(mastery: number): MasteryLevel {
  if (mastery <= 20) return "Unknown"
  if (mastery <= 40) return "Learning"
  if (mastery <= 60) return "Familiar"
  if (mastery <= 80) return "Good"
  return "Mastered"
}
