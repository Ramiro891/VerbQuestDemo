export type Difficulty = "easy" | "medium" | "hard"

export type Verb = {
  id: string
  base: string
  past: string
  pastParticiple: string
  ingForm: string
  thirdPerson: string
  translation: string
  difficulty: Difficulty
  exampleSentences: string[]
}

export type VerbForm = "base" | "past" | "pastParticiple" | "ingForm" | "thirdPerson" | "translation"
