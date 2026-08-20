const COLORS = ["violet", "green", "blue", "amber", "coral"]
const PARTICLE_COUNT = 10

type ConfettiProps = { active: boolean }

export default function Confetti({ active }: ConfettiProps) {
  if (!active) return null

  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        const x0 = (Math.random() - 0.5) * 10
        const x1 = (Math.random() - 0.5) * 140
        const spin = (Math.random() - 0.5) * 720
        return (
          <span
            key={i}
            className={`confetti-piece ${COLORS[i % COLORS.length]}`}
            style={
              {
                left: `${8 + i * 8}%`,
                animationDelay: `${i * 20}ms`,
                "--x0": `${x0}px`,
                "--x1": `${x1}px`,
                "--spin": `${spin}deg`,
              } as React.CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
