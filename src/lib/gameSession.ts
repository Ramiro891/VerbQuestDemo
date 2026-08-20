import type { Verb, VerbMastery, PlayerProgress } from "../types"
import type { TenseId } from "../types/tense"
import { VERBS, getVerbById } from "../data/verbs"
import { shuffle } from "../utils/random"
import { getDueVerbs, recordVerbAnswer, recordSession, recordTenseAnswer } from "./progress"
import { XP_REWARDS } from "./xp"

export function pickSessionVerbs(count: number, pool: Verb[] = VERBS): Verb[] {
  const picked: Verb[] = []
  const seen = new Set<string>()

  for (const record of getDueVerbs()) {
    const verb = getVerbById(record.verbId)
    if (verb && pool.includes(verb) && !seen.has(verb.id)) {
      picked.push(verb)
      seen.add(verb.id)
    }
    if (picked.length >= count) return picked
  }

  for (const verb of shuffle(pool)) {
    if (!seen.has(verb.id)) {
      picked.push(verb)
      seen.add(verb.id)
    }
    if (picked.length >= count) break
  }

  return picked
}

export function reportAnswer(verbId: string, correct: boolean, tense?: TenseId): VerbMastery {
  const record = recordVerbAnswer(verbId, correct)
  if (tense) recordTenseAnswer(tense, correct)
  return record
}

export type SessionOutcome = {
  gameId: string
  verbIds: string[]
  correct: number
  incorrect: number
  durationMs: number
  perfect?: boolean
}

export function completeSession(outcome: SessionOutcome): PlayerProgress {
  const xpEarned = outcome.perfect ? XP_REWARDS.perfectStreak : 0
  return recordSession({
    gameId: outcome.gameId,
    verbIds: outcome.verbIds,
    correct: outcome.correct,
    incorrect: outcome.incorrect,
    xpEarned,
    durationMs: outcome.durationMs,
    completedAt: new Date().toISOString(),
  })
}
