import type { Verb } from "../types/verb"
import type { TenseId, Subject } from "../types/tense"

const THIRD_PERSON_SINGULAR: Subject[] = ["He", "She"]

function isThirdPersonSingular(subject: Subject): boolean {
  return THIRD_PERSON_SINGULAR.includes(subject)
}

function beCurrent(subject: Subject): string {
  if (subject === "I") return "am"
  return isThirdPersonSingular(subject) ? "is" : "are"
}

function bePast(subject: Subject): string {
  if (subject === "I" || isThirdPersonSingular(subject)) return "was"
  return "were"
}

function haveForm(subject: Subject): string {
  return isThirdPersonSingular(subject) ? "has" : "have"
}

export function conjugateParts(verb: Verb, tense: TenseId, subject: Subject): { subject: Subject; verbPhrase: string } {
  const third = isThirdPersonSingular(subject)
  const isBeVerb = verb.id === "be"

  switch (tense) {
    case "presentSimple":
      return { subject, verbPhrase: isBeVerb ? beCurrent(subject) : third ? verb.thirdPerson : verb.base }
    case "presentContinuous":
      return { subject, verbPhrase: `${beCurrent(subject)} ${verb.ingForm}` }
    case "pastSimple":
      return { subject, verbPhrase: isBeVerb ? bePast(subject) : verb.past }
    case "pastContinuous":
      return { subject, verbPhrase: `${bePast(subject)} ${verb.ingForm}` }
    case "presentPerfect":
      return { subject, verbPhrase: `${haveForm(subject)} ${verb.pastParticiple}` }
    case "pastPerfect":
      return { subject, verbPhrase: `had ${verb.pastParticiple}` }
    case "futureSimple":
      return { subject, verbPhrase: `will ${verb.base}` }
    case "goingTo":
      return { subject, verbPhrase: `${beCurrent(subject)} going to ${verb.base}` }
  }
}

export function conjugate(verb: Verb, tense: TenseId, subject: Subject): string {
  const { verbPhrase } = conjugateParts(verb, tense, subject)
  return `${subject} ${verbPhrase}.`
}
