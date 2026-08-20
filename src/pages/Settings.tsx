import { useState } from "react"
import { getPreferences, setPreferences } from "../lib/preferences"
import { isSpeechSupported } from "../lib/audio"

export default function Settings() {
  const [prefs, setPrefs] = useState(() => getPreferences())

  function toggleAudio() {
    setPrefs(setPreferences({ audioEnabled: !prefs.audioEnabled }))
  }

  return (
    <section>
      <h1>Settings</h1>

      <label className="setting-row">
        <span>Pronunciation audio</span>
        <input type="checkbox" checked={prefs.audioEnabled} onChange={toggleAudio} disabled={!isSpeechSupported()} />
      </label>

      {!isSpeechSupported() && <p className="setting-note">Your browser doesn&apos;t support audio playback.</p>}
    </section>
  )
}
