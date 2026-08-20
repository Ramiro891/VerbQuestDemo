import { useMemo, useState } from "react"
import { VERBS } from "../data/verbs"
import { TENSES, SUBJECTS, type Subject } from "../types/tense"
import { conjugate } from "../lib/conjugation"
import { speak, isSpeechSupported } from "../lib/audio"

export default function TenseLab() {
  const [verbId, setVerbId] = useState(VERBS[0].id)
  const [subject, setSubject] = useState<Subject>("I")

  const verb = useMemo(() => VERBS.find((v) => v.id === verbId) ?? VERBS[0], [verbId])

  return (
    <section>
      <h1>Tense Lab</h1>

      <div className="tense-lab-controls">
        <select value={verbId} onChange={(e) => setVerbId(e.target.value)} aria-label="Verb">
          {VERBS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.base}
            </option>
          ))}
        </select>

        <div className="subject-toggle">
          {SUBJECTS.map((s) => (
            <button
              key={s}
              className={`btn-chunky ${s === subject ? "violet" : "neutral"}`}
              onClick={() => setSubject(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="verb-translation">{verb.translation}</p>

      <ul className="tense-list">
        {TENSES.map((t) => {
          const sentence = conjugate(verb, t.id, subject)
          return (
            <li key={t.id} className="tense-row">
              <span className="tense-label">{t.label}</span>
              <span className="tense-sentence">{sentence}</span>
              {isSpeechSupported() && (
                <button className="icon-btn" onClick={() => speak(sentence)} aria-label={`Listen: ${sentence}`}>
                  🔊
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
