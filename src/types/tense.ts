export type TenseId =
  | "presentSimple"
  | "presentContinuous"
  | "pastSimple"
  | "pastContinuous"
  | "presentPerfect"
  | "pastPerfect"
  | "futureSimple"
  | "goingTo"

export type TenseGroup = "present" | "past" | "perfect" | "future" | "mixed"

export const TENSES: { id: TenseId; label: string; group: TenseGroup }[] = [
  { id: "presentSimple", label: "Present Simple", group: "present" },
  { id: "presentContinuous", label: "Present Continuous", group: "present" },
  { id: "pastSimple", label: "Past Simple", group: "past" },
  { id: "pastContinuous", label: "Past Continuous", group: "past" },
  { id: "presentPerfect", label: "Present Perfect", group: "perfect" },
  { id: "pastPerfect", label: "Past Perfect", group: "perfect" },
  { id: "futureSimple", label: "Future Simple", group: "future" },
  { id: "goingTo", label: "Going to", group: "future" },
]

export type Subject = "I" | "You" | "He" | "She" | "We" | "They"

export const SUBJECTS: Subject[] = ["I", "You", "He", "She", "We", "They"]
