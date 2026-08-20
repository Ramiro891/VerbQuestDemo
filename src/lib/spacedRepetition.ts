import type { VerbMastery } from "../types"

const REVIEW_INTERVALS_HOURS = [4, 8, 24, 72, 168, 336, 720]

export function computeNextReview(record: VerbMastery, correct: boolean, now: Date = new Date()): string {
  const stepIndex = correct ? Math.min(record.streak, REVIEW_INTERVALS_HOURS.length - 1) : 0
  const hours = correct ? REVIEW_INTERVALS_HOURS[stepIndex] : 1
  return new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString()
}

export function isDue(record: VerbMastery, now: Date = new Date()): boolean {
  if (!record.nextReview) return true
  return new Date(record.nextReview).getTime() <= now.getTime()
}

export function sortByPriority(records: VerbMastery[], now: Date = new Date()): VerbMastery[] {
  return [...records].sort((a, b) => {
    const aDue = isDue(a, now) ? 0 : 1
    const bDue = isDue(b, now) ? 0 : 1
    if (aDue !== bDue) return aDue - bDue
    return a.mastery - b.mastery
  })
}
