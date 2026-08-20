import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { getProgress, touchDailyActivity } from "../lib/progress"
import { getLevelForXp } from "../lib/xp"
import { BoltIcon, TrophyIcon, StarIcon, FlameIcon, GamepadIcon, TargetIcon, FlaskIcon, ChartIcon } from "../components/icons"

const DESTINATIONS = [
  { path: "/arcade", label: "Arcade", description: "Play verb games", accent: "purple", icon: GamepadIcon },
  { path: "/focus", label: "Focus", description: "Drill your weak verbs", accent: "pink", icon: TargetIcon },
  { path: "/tense-lab", label: "Tense Lab", description: "Explore all tenses", accent: "teal", icon: FlaskIcon },
  { path: "/progress", label: "Progress", description: "Track your growth", accent: "gold", icon: ChartIcon },
]

export default function Home() {
  const [progress, setProgress] = useState(() => getProgress())

  useEffect(() => {
    setProgress(touchDailyActivity())
  }, [])

  const levelInfo = useMemo(() => getLevelForXp(progress.xp), [progress.xp])

  return (
    <section className="home">
      <header className="home-header">
        <div className="home-logo">
          <span className="home-logo-icon">
            <BoltIcon />
          </span>
          <span className="home-logo-text">VerbQuest</span>
        </div>

        <div className="home-badges">
          <span className="badge badge-level">
            <TrophyIcon className="badge-icon" /> Lvl {levelInfo.level}
          </span>
          <span className="badge badge-xp">
            <StarIcon className="badge-icon" /> {progress.xp.toLocaleString()}
          </span>
          <span className="badge badge-streak">
            <FlameIcon className="badge-icon" /> {progress.currentStreak}
          </span>
        </div>
      </header>

      <p className="tagline">Master English verbs by playing.</p>

      <Link to="/arcade" className="quick-play-btn btn-chunky violet">
        Quick Play
      </Link>

      <div className="home-links-grid">
        {DESTINATIONS.map((d) => {
          const Icon = d.icon
          return (
            <Link key={d.path} to={d.path} className={`home-link-card accent-${d.accent}`}>
              <span className="home-link-icon">
                <Icon />
              </span>
              <span className="home-link-label">{d.label}</span>
              <span className="home-link-description">{d.description}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
