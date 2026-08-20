export type StreakUpdateResult = {
  currentStreak: number
  longestStreak: number
  lastActiveDate: string
}

function daysBetween(a: Date, b: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / msPerDay)
}

export function updateStreak(
  lastActiveDate: string | null,
  currentStreak: number,
  longestStreak: number,
  now: Date = new Date()
): StreakUpdateResult {
  const todayIso = now.toISOString().slice(0, 10)

  if (!lastActiveDate) {
    return { currentStreak: 1, longestStreak: Math.max(1, longestStreak), lastActiveDate: todayIso }
  }

  const diff = daysBetween(new Date(lastActiveDate), now)

  if (diff === 0) {
    return { currentStreak, longestStreak, lastActiveDate: todayIso }
  }
  if (diff === 1) {
    const next = currentStreak + 1
    return { currentStreak: next, longestStreak: Math.max(longestStreak, next), lastActiveDate: todayIso }
  }
  return { currentStreak: 1, longestStreak: Math.max(longestStreak, 1), lastActiveDate: todayIso }
}
