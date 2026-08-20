import { getFocusVerbs } from "../lib/progress"
import { getMasteryLevel } from "../lib/mastery"
import { getVerbById } from "../data/verbs"
import { speak, isSpeechSupported } from "../lib/audio"

export default function Focus() {
  const focusVerbs = getFocusVerbs(10)

  return (
    <section>
      <h1>Focus</h1>
      <p className="page-subtitle">Verbs that need the most practice, based on your real performance.</p>

      <ul className="focus-list">
        {focusVerbs.map((record) => {
          const verb = getVerbById(record.verbId)
          if (!verb) return null
          return (
            <li key={record.verbId} className="focus-item">
              <div>
                <span className="focus-verb">{verb.base}</span>
                <span className="focus-translation">{verb.translation}</span>
              </div>
              <div className="focus-meta">
                <span className="focus-level">{getMasteryLevel(record.mastery)}</span>
                {isSpeechSupported() && (
                  <button className="icon-btn" onClick={() => speak(verb.base)} aria-label={`Listen to ${verb.base}`}>
                    🔊
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
