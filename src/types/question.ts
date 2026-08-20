import type { VerbForm } from "./verb"
import type { TenseId, Subject } from "./tense"

export type QuestionFormat =
  | "multipleChoice"
  | "fillInBlank"
  | "sentenceCompletion"
  | "tenseIdentification"
  | "contextual"
  | "writing"

export type Question = {
  id: string
  verbId: string
  format: QuestionFormat
  target: VerbForm | "tense"
  prompt: string
  correctAnswer: string
  options?: string[]
  tense?: TenseId
  subject?: Subject
}

export type QuestionEngineOptions = {
  formats?: QuestionFormat[]
  targets?: (VerbForm | "tense")[]
  tenses?: TenseId[]
  difficulty?: ("easy" | "medium" | "hard")[]
}
