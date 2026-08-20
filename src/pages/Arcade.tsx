import { Link } from "react-router-dom"
import { GAMES } from "../games/registry"

export default function Arcade() {
  return (
    <section>
      <h1>Arcade</h1>

      {GAMES.length === 0 ? (
        <p className="empty-state">No games are installed yet. They&apos;ll show up here as soon as they&apos;re built.</p>
      ) : (
        <div className="games-grid">
          {GAMES.map((game) => (
            <Link key={game.id} to={game.path} className="game-card">
              <h2>{game.title}</h2>
              <p>{game.description}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
