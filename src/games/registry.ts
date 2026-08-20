import type { GameDefinition } from "../types/game"
import { WORD_HUNT_GAME } from "./wordHunt/meta"
import { VERB_INVADERS_GAME } from "./verbInvaders/meta"
import { VERB_RUNNER_GAME } from "./verbRunner/meta"
import { MEMORY_GAME } from "./memory/meta"
import { TYPE_RUSH_GAME } from "./typeRush/meta"
import { VERB_DUEL_GAME } from "./verbDuel/meta"
import { BOSS_BATTLE_GAME } from "./bossBattle/meta"

export const GAMES: GameDefinition[] = [
  WORD_HUNT_GAME,
  VERB_INVADERS_GAME,
  VERB_RUNNER_GAME,
  MEMORY_GAME,
  TYPE_RUSH_GAME,
  VERB_DUEL_GAME,
  BOSS_BATTLE_GAME,
]
