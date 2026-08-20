import { NavLink } from "react-router-dom"
import { HouseIcon, GamepadIcon, TargetIcon, FlaskIcon, ChartIcon, GearIcon } from "./icons"

const NAV_ITEMS = [
  { path: "/", label: "Home", icon: HouseIcon },
  { path: "/arcade", label: "Arcade", icon: GamepadIcon },
  { path: "/focus", label: "Focus", icon: TargetIcon },
  { path: "/tense-lab", label: "Tense Lab", icon: FlaskIcon },
  { path: "/progress", label: "Progress", icon: ChartIcon },
  { path: "/settings", label: "Settings", icon: GearIcon },
]

export default function NavBar() {
  return (
    <nav className="nav-bar">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            <Icon className="nav-link-icon" />
            <span className="nav-link-label">{item.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
