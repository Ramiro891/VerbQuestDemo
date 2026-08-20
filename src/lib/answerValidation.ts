// Central text-answer normalizer/comparator. Any game that accepts typed input (Type Rush today)
// must go through this instead of reimplementing its own case/whitespace handling.
//
// This validates ONLY against the verb's single canonical form stored in the data model — it does
// NOT accept hardcoded alternate spellings (e.g. "learnt" for "learned"). If that's ever needed,
// it requires extending the Verb data model with an alternates list, not improvising synonyms here.
export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ")
}

export function isCorrectAnswer(input: string, correctAnswer: string): boolean {
  return normalizeAnswer(input) === normalizeAnswer(correctAnswer)
}
