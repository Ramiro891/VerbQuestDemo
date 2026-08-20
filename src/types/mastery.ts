export type MasteryLevel = "Unknown" | "Learning" | "Familiar" | "Good" | "Mastered"

export type VerbMastery = {
  verbId: string
  correctAnswers: number
  incorrectAnswers: number
  accuracy: number
  streak: number
  mastery: number
  lastPracticed: string | null
  nextReview: string | null
}

export type MasteryMap = Record<string, VerbMastery>
