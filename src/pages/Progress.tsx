import { useMemo } from "react"
import { getProgress, getDashboardStats, getTenseProgress, getRecentSessions } from "../lib/progress"
import { getLevelForXp, xpToNextLevel } from "../lib/xp"
import { getVerbById } from "../data/verbs"

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  )
}

export default function ProgressPage() {
  const progress = useMemo(() => getProgress(), [])
  const stats = useMemo(() => getDashboardStats(), [])
  const tenseProgress = useMemo(() => getTenseProgress(), [])
  const recentSessions = useMemo(() => getRecentSessions(5), [])
  const levelInfo = getLevelForXp(progress.xp)
  const nextLevel = xpToNextLevel(progress.xp)

  return (
    <section>
      <h1>Progress</h1>

      <div className="stat-grid">
        <StatCard label="Level" value={`${levelInfo.level} · ${levelInfo.name}`} />
        <StatCard label="XP" value={progress.xp} />
        <StatCard label="Accuracy" value={`${stats.accuracy}%`} />
        <StatCard label="Verbs mastered" value={`${stats.verbsMastered} / ${stats.totalVerbs}`} />
        <StatCard label="Verbs practiced" value={`${stats.verbsPracticed} / ${stats.totalVerbs}`} />
        <StatCard label="Streak" value={`${progress.currentStreak} days`} />
      </div>

      {nextLevel.next && (
        <p className="next-level-hint">
          {nextLevel.remaining} XP to {nextLevel.next.name}
        </p>
      )}

      <div className="progress-section">
        <h2>By tense</h2>
        <ul className="tense-progress-list">
          {tenseProgress.map((t) => (
            <li key={t.tense}>
              <span className="tense-progress-label">{t.label}</span>
              <div className="tense-bar-track">
                <div className="tense-bar-fill" style={{ width: `${t.attempts > 0 ? t.accuracy : 0}%` }} />
              </div>
              <span className="tense-bar-value">{t.attempts > 0 ? `${t.accuracy}%` : "—"}</span>
            </li>
          ))}
        </ul>
      </div>

      {stats.weakVerbs.length > 0 && (
        <div className="progress-section">
          <h2>Weak verbs</h2>
          <ul className="verb-chip-list">
            {stats.weakVerbs.map((r) => {
              const verb = getVerbById(r.verbId)
              return verb ? (
                <li key={r.verbId} className="verb-chip weak">
                  {verb.base}
                </li>
              ) : null
            })}
          </ul>
        </div>
      )}

      {stats.strongVerbs.length > 0 && (
        <div className="progress-section">
          <h2>Strong verbs</h2>
          <ul className="verb-chip-list">
            {stats.strongVerbs.map((r) => {
              const verb = getVerbById(r.verbId)
              return verb ? (
                <li key={r.verbId} className="verb-chip strong">
                  {verb.base}
                </li>
              ) : null
            })}
          </ul>
        </div>
      )}

      <div className="progress-section">
        <h2>Recent activity</h2>
        {recentSessions.length === 0 ? (
          <p className="empty-state">No sessions played yet.</p>
        ) : (
          <ul className="session-list">
            {recentSessions.map((s, i) => (
              <li key={i}>
                {s.gameId} · {s.correct}/{s.correct + s.incorrect} correct
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
