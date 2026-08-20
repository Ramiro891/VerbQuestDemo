import { storage, STORAGE_KEYS } from "./storage"
import type { PlayerProgress, MasteryMap, VerbMastery, XpEventType, SessionResult, TenseStats } from "../types"
import { TENSES, type TenseId } from "../types/tense"
import { VERBS } from "../data/verbs"
import { createInitialMastery, recordAnswer, getMasteryLevel } from "./mastery"
import { XP_REWARDS, getLevelForXp } from "./xp"
import { updateStreak } from "./streak"
import { sortByPriority, isDue } from "./spacedRepetition"

const DEFAULT_PROGRESS: PlayerProgress = {
  xp: 0,
  level: 1,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  gamesPlayed: {},
  sessionsCompleted: 0,
}

export function getProgress(): PlayerProgress {
  return storage.get<PlayerProgress>(STORAGE_KEYS.PROGRESS) ?? DEFAULT_PROGRESS
}

function saveProgress(progress: PlayerProgress): void {
  storage.set(STORAGE_KEYS.PROGRESS, progress)
}

export function getMasteryMap(): MasteryMap {
  return storage.get<MasteryMap>(STORAGE_KEYS.MASTERY) ?? {}
}

function saveMasteryMap(map: MasteryMap): void {
  storage.set(STORAGE_KEYS.MASTERY, map)
}

export function getVerbMastery(verbId: string): VerbMastery {
  return getMasteryMap()[verbId] ?? createInitialMastery(verbId)
}

export function addXp(eventType: XpEventType): PlayerProgress {
  const progress = getProgress()
  const xp = progress.xp + XP_REWARDS[eventType]
  const updated: PlayerProgress = { ...progress, xp, level: getLevelForXp(xp).level }
  saveProgress(updated)
  return updated
}

export function touchDailyActivity(now: Date = new Date()): PlayerProgress {
  const progress = getProgress()
  const streakResult = updateStreak(progress.lastActiveDate, progress.currentStreak, progress.longestStreak, now)
  const updated: PlayerProgress = {
    ...progress,
    currentStreak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
    lastActiveDate: streakResult.lastActiveDate,
  }
  saveProgress(updated)
  return updated
}

export function recordVerbAnswer(verbId: string, correct: boolean, now: Date = new Date()): VerbMastery {
  const map = getMasteryMap()
  const existing = map[verbId] ?? createInitialMastery(verbId)
  const updatedRecord = recordAnswer(existing, correct, now)
  map[verbId] = updatedRecord
  saveMasteryMap(map)
  if (correct) addXp("correctAnswer")
  return updatedRecord
}

export function recordSession(result: SessionResult): PlayerProgress {
  const progress = getProgress()
  const gamesPlayed = {
    ...progress.gamesPlayed,
    [result.gameId]: (progress.gamesPlayed[result.gameId] ?? 0) + 1,
  }
  const xp = progress.xp + result.xpEarned + XP_REWARDS.completeSession
  const sessions = storage.get<SessionResult[]>(STORAGE_KEYS.SESSIONS) ?? []
  storage.set(STORAGE_KEYS.SESSIONS, [...sessions, result].slice(-50))

  const updated: PlayerProgress = {
    ...progress,
    xp,
    level: getLevelForXp(xp).level,
    gamesPlayed,
    sessionsCompleted: progress.sessionsCompleted + 1,
  }
  saveProgress(updated)
  return updated
}

export function getRecentSessions(limit = 10): SessionResult[] {
  const sessions = storage.get<SessionResult[]>(STORAGE_KEYS.SESSIONS) ?? []
  return sessions.slice(-limit).reverse()
}

function allMasteryRecords(map: MasteryMap): VerbMastery[] {
  return VERBS.map((v) => map[v.id] ?? createInitialMastery(v.id))
}

export function getWeakVerbs(limit = 10): VerbMastery[] {
  const records = allMasteryRecords(getMasteryMap()).filter((r) => r.correctAnswers + r.incorrectAnswers > 0)
  return [...records].sort((a, b) => a.mastery - b.mastery).slice(0, limit)
}

export function getFocusVerbs(limit = 10): VerbMastery[] {
  const records = allMasteryRecords(getMasteryMap())
  return [...records].sort((a, b) => a.mastery - b.mastery).slice(0, limit)
}

export function getStrongVerbs(limit = 10): VerbMastery[] {
  const records = allMasteryRecords(getMasteryMap()).filter((r) => r.correctAnswers + r.incorrectAnswers > 0)
  return [...records].sort((a, b) => b.mastery - a.mastery).slice(0, limit)
}

export function getDueVerbs(now: Date = new Date()): VerbMastery[] {
  const records = allMasteryRecords(getMasteryMap())
  return sortByPriority(
    records.filter((r) => isDue(r, now)),
    now
  )
}

export function getDashboardStats() {
  const records = allMasteryRecords(getMasteryMap())
  const practiced = records.filter((r) => r.correctAnswers + r.incorrectAnswers > 0)
  const mastered = records.filter((r) => getMasteryLevel(r.mastery) === "Mastered")
  const totalCorrect = records.reduce((sum, r) => sum + r.correctAnswers, 0)
  const totalAnswers = records.reduce((sum, r) => sum + r.correctAnswers + r.incorrectAnswers, 0)
  const accuracy = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0

  return {
    verbsPracticed: practiced.length,
    verbsMastered: mastered.length,
    totalVerbs: VERBS.length,
    accuracy,
    weakVerbs: getWeakVerbs(5),
    strongVerbs: getStrongVerbs(5),
  }
}

export function getTenseStats(): TenseStats {
  return storage.get<TenseStats>(STORAGE_KEYS.TENSE_STATS) ?? {}
}

export function recordTenseAnswer(tense: TenseId, correct: boolean): TenseStats {
  const stats = getTenseStats()
  const current = stats[tense] ?? { correct: 0, incorrect: 0 }
  const updated: TenseStats = {
    ...stats,
    [tense]: {
      correct: current.correct + (correct ? 1 : 0),
      incorrect: current.incorrect + (correct ? 0 : 1),
    },
  }
  storage.set(STORAGE_KEYS.TENSE_STATS, updated)
  return updated
}

export function getTenseProgress(): { tense: TenseId; label: string; accuracy: number; attempts: number }[] {
  const stats = getTenseStats()
  return TENSES.map((t) => {
    const s = stats[t.id]
    const attempts = s ? s.correct + s.incorrect : 0
    const accuracy = attempts > 0 ? Math.round((s!.correct / attempts) * 100) : 0
    return { tense: t.id, label: t.label, accuracy, attempts }
  })
}
