import type { Verb, VerbForm } from "../types/verb"
import type { Question, QuestionFormat, QuestionEngineOptions } from "../types/question"
import { TENSES, SUBJECTS, type TenseId, type Subject } from "../types/tense"
import { VERBS } from "../data/verbs"
import { conjugateParts } from "./conjugation"
import { shuffle, pickRandom } from "../utils/random"

const ALL_FORMS: VerbForm[] = ["base", "past", "pastParticiple", "ingForm", "thirdPerson", "translation"]

const FORM_LABELS: Record<VerbForm, string> = {
  base: "base form",
  past: "past",
  pastParticiple: "past participle",
  ingForm: "-ing form",
  thirdPerson: "third person",
  translation: "translation",
}

const TIME_HINTS: Partial<Record<TenseId, string>> = {
  pastSimple: "yesterday",
  presentContinuous: "right now",
  pastContinuous: "at that moment",
  presentPerfect: "already",
  pastPerfect: "before that",
  futureSimple: "tomorrow",
  goingTo: "next week",
}

function makeId(...parts: string[]): string {
  return [...parts, Date.now().toString(36), Math.random().toString(36).slice(2, 7)].join("-")
}

function getForm(verb: Verb, target: VerbForm): string {
  return verb[target]
}

function buildDistractors(verb: Verb, target: VerbForm, pool: Verb[], count: number): string[] {
  const correctValue = getForm(verb, target)
  const seen = new Set<string>([correctValue])
  const distractors: string[] = []
  for (const candidate of shuffle(pool.filter((v) => v.id !== verb.id))) {
    const value = getForm(candidate, target)
    if (!seen.has(value)) {
      seen.add(value)
      distractors.push(value)
    }
    if (distractors.length >= count) break
  }
  return distractors
}

export function generateMultipleChoiceQuestion(verb: Verb, target: VerbForm, pool: Verb[] = VERBS): Question {
  const correctAnswer = getForm(verb, target)
  const distractors = buildDistractors(verb, target, pool, 3)
  const options = shuffle([correctAnswer, ...distractors])
  return {
    id: makeId(verb.id, target, "mc"),
    verbId: verb.id,
    format: "multipleChoice",
    target,
    prompt: target === "translation" ? `Translation of "${verb.base}"?` : `${capitalize(FORM_LABELS[target])} of "${verb.base.toUpperCase()}"?`,
    correctAnswer,
    options,
  }
}

export function generateWritingQuestion(verb: Verb, target: Exclude<VerbForm, "translation">): Question {
  const correctAnswer = getForm(verb, target)
  return {
    id: makeId(verb.id, target, "write"),
    verbId: verb.id,
    format: "writing",
    target,
    prompt: `${capitalize(FORM_LABELS[target])} of "${verb.base.toUpperCase()}"?`,
    correctAnswer,
  }
}

function findFormInSentence(sentence: string, verb: Verb): { form: VerbForm; word: string } | null {
  const forms: VerbForm[] = ["base", "past", "pastParticiple", "ingForm", "thirdPerson"]
  const words = sentence.split(/\s+/)
  for (const raw of words) {
    const clean = raw.replace(/[.,!?;:"']/g, "")
    for (const form of forms) {
      if (clean.toLowerCase() === verb[form].toLowerCase()) {
        return { form, word: raw }
      }
    }
  }
  return null
}

function blankSentence(sentence: string, word: string): string {
  const idx = sentence.indexOf(word)
  if (idx === -1) return sentence
  return sentence.slice(0, idx) + "___" + sentence.slice(idx + word.length)
}

export function generateFillInBlankQuestion(verb: Verb, pool: Verb[] = VERBS): Question | null {
  for (const sentence of shuffle(verb.exampleSentences)) {
    const match = findFormInSentence(sentence, verb)
    if (match) {
      const value = getForm(verb, match.form)
      const distractors = buildDistractors(verb, match.form, pool, 3)
      const options = shuffle([value, ...distractors])
      return {
        id: makeId(verb.id, match.form, "fib"),
        verbId: verb.id,
        format: "fillInBlank",
        target: match.form,
        prompt: blankSentence(sentence, match.word),
        correctAnswer: value,
        options,
      }
    }
  }
  return null
}

export function generateSentenceCompletionQuestion(verb: Verb): Question | null {
  for (const sentence of shuffle(verb.exampleSentences)) {
    const match = findFormInSentence(sentence, verb)
    if (match) {
      const value = getForm(verb, match.form)
      return {
        id: makeId(verb.id, match.form, "sc"),
        verbId: verb.id,
        format: "sentenceCompletion",
        target: match.form,
        prompt: blankSentence(sentence, match.word),
        correctAnswer: value,
      }
    }
  }
  return null
}

export function generateTenseIdentificationQuestion(verb: Verb, tenseId?: TenseId, subject?: Subject): Question {
  const tense = tenseId ?? pickRandom(TENSES).id
  const subj = subject ?? pickRandom(SUBJECTS)
  const { verbPhrase } = conjugateParts(verb, tense, subj)
  const sentence = `${subj} ${verbPhrase}.`
  const correctLabel = TENSES.find((t) => t.id === tense)!.label
  const distractorLabels = shuffle(TENSES.filter((t) => t.id !== tense))
    .slice(0, 3)
    .map((t) => t.label)
  const options = shuffle([correctLabel, ...distractorLabels])

  return {
    id: makeId(verb.id, tense, "ti"),
    verbId: verb.id,
    format: "tenseIdentification",
    target: "tense",
    prompt: `Which tense is this? "${sentence}"`,
    correctAnswer: correctLabel,
    options,
    tense,
    subject: subj,
  }
}

export function generateContextualQuestion(verb: Verb, tenseId?: TenseId, subject?: Subject): Question {
  const tense = tenseId ?? pickRandom(TENSES).id
  const subj = subject ?? pickRandom(SUBJECTS)
  const { verbPhrase } = conjugateParts(verb, tense, subj)
  const hint = TIME_HINTS[tense]

  return {
    id: makeId(verb.id, tense, "ctx"),
    verbId: verb.id,
    format: "contextual",
    target: "base",
    prompt: `${subj} ___ (${verb.base})${hint ? ` — ${hint}` : ""}`,
    correctAnswer: verbPhrase,
    tense,
    subject: subj,
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const DEFAULT_FORMATS: QuestionFormat[] = [
  "multipleChoice",
  "fillInBlank",
  "writing",
  "tenseIdentification",
  "contextual",
  "sentenceCompletion",
]

export function generateQuestion(verb: Verb, options: QuestionEngineOptions = {}, pool: Verb[] = VERBS): Question {
  const formats = options.formats && options.formats.length > 0 ? options.formats : DEFAULT_FORMATS
  const format = pickRandom(formats)
  const targets = (options.targets?.filter((t): t is VerbForm => t !== "tense") ?? ALL_FORMS) as VerbForm[]
  const tenses = options.tenses && options.tenses.length > 0 ? options.tenses : TENSES.map((t) => t.id)

  switch (format) {
    case "multipleChoice":
      return generateMultipleChoiceQuestion(verb, pickRandom(targets), pool)
    case "writing": {
      const writable = targets.filter((t) => t !== "translation")
      return generateWritingQuestion(verb, pickRandom(writable.length > 0 ? writable : ["past"]))
    }
    case "fillInBlank":
      return generateFillInBlankQuestion(verb, pool) ?? generateMultipleChoiceQuestion(verb, pickRandom(targets), pool)
    case "sentenceCompletion":
      return generateSentenceCompletionQuestion(verb) ?? generateWritingQuestion(verb, "past")
    case "tenseIdentification":
      return generateTenseIdentificationQuestion(verb, pickRandom(tenses))
    case "contextual":
      return generateContextualQuestion(verb, pickRandom(tenses))
    default:
      return generateMultipleChoiceQuestion(verb, "past", pool)
  }
}

export function generateQuestionSet(verbs: Verb[], count: number, options: QuestionEngineOptions = {}, pool: Verb[] = VERBS): Question[] {
  const questions: Question[] = []
  for (let i = 0; i < count; i++) {
    const verb = verbs[i % verbs.length]
    questions.push(generateQuestion(verb, options, pool))
  }
  return questions
}
