import { Routes, Route } from "react-router-dom"
import "./App.css"
import Layout from "./components/Layout"
import Home from "./pages/Home"
import Arcade from "./pages/Arcade"
import Focus from "./pages/Focus"
import ProgressPage from "./pages/Progress"
import TenseLab from "./pages/TenseLab"
import Settings from "./pages/Settings"
import WordHunt from "./games/wordHunt/WordHunt"
import { WORD_HUNT_GAME } from "./games/wordHunt/meta"
import VerbInvaders from "./games/verbInvaders/VerbInvaders"
import { VERB_INVADERS_GAME } from "./games/verbInvaders/meta"
import VerbRunner from "./games/verbRunner/VerbRunner"
import { VERB_RUNNER_GAME } from "./games/verbRunner/meta"
import Memory from "./games/memory/Memory"
import { MEMORY_GAME } from "./games/memory/meta"
import TypeRush from "./games/typeRush/TypeRush"
import { TYPE_RUSH_GAME } from "./games/typeRush/meta"
import VerbDuel from "./games/verbDuel/VerbDuel"
import { VERB_DUEL_GAME } from "./games/verbDuel/meta"
import BossBattle from "./games/bossBattle/BossBattle"
import { BOSS_BATTLE_GAME } from "./games/bossBattle/meta"

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/arcade" element={<Arcade />} />
        <Route path="/focus" element={<Focus />} />
        <Route path="/tense-lab" element={<TenseLab />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<Settings />} />
        <Route path={WORD_HUNT_GAME.path} element={<WordHunt />} />
        <Route path={VERB_INVADERS_GAME.path} element={<VerbInvaders />} />
        <Route path={VERB_RUNNER_GAME.path} element={<VerbRunner />} />
        <Route path={MEMORY_GAME.path} element={<Memory />} />
        <Route path={TYPE_RUSH_GAME.path} element={<TypeRush />} />
        <Route path={VERB_DUEL_GAME.path} element={<VerbDuel />} />
        <Route path={BOSS_BATTLE_GAME.path} element={<BossBattle />} />
      </Route>
    </Routes>
  )
}

export default App
