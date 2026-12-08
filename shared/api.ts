import type { Cat } from './rules'
import type { GameEvent, GameState, Outfit } from './sim'

export interface JoinRequest { name: string; cat: Cat; country: string }
export interface JoinResponse { token: string; state: GameState; serverNow: number }
export interface StateResponse { state: GameState; serverNow: number; away: number | null }
export interface SyncRequest { seq: number; events: GameEvent[] }
export interface SyncResponse { state: GameState; serverNow: number; away: number | null; rejected: number; capped: boolean }
export interface LeaderRow { rank: number; name: string; cat: Cat; outfit: Outfit; lifetime: number; me: boolean; country: string; stage: number }
export interface LeaderboardResponse { scope: 'world' | 'country'; country: string | null; top: LeaderRow[]; me: LeaderRow | null }
export interface GeoResponse { country: string }
export interface ApiError { error: 'invalid' | 'name_taken' | 'unauthorized' | 'conflict' }
