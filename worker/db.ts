import { perSec, type Cat } from '../shared/rules'
import type { LeaderRow, LeaderboardResponse } from '../shared/api'
import type { GameState } from '../shared/sim'

export interface PlayerRow { id: number; name: string; cat: Cat; state: string; version: number }

const columns = (s: GameState) => [s.lifetime, perSec(s.owned, s.secondCat), s.syncedAt, JSON.stringify(s.outfits.main)] as const

export async function insertPlayer(
  db: D1Database,
  p: { name: string; key: string; tokenHash: string; state: GameState },
): Promise<'ok' | 'taken'> {
  try {
    await db
      .prepare('INSERT INTO players (name, name_key, token_hash, cat, state, lifetime, per_sec, synced_at, outfit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(p.name, p.key, p.tokenHash, p.state.cat, JSON.stringify(p.state), ...columns(p.state))
      .run()
    return 'ok'
  } catch (e) {
    if (String(e).includes('UNIQUE')) return 'taken'
    throw e
  }
}

export function loadByToken(db: D1Database, hash: string): Promise<PlayerRow | null> {
  return db.prepare('SELECT id, name, cat, state, version FROM players WHERE token_hash = ?').bind(hash).first<PlayerRow>()
}

export function loadById(db: D1Database, id: number): Promise<PlayerRow | null> {
  return db.prepare('SELECT id, name, cat, state, version FROM players WHERE id = ?').bind(id).first<PlayerRow>()
}

export async function saveIfVersion(db: D1Database, id: number, version: number, state: GameState): Promise<boolean> {
  const r = await db
    .prepare('UPDATE players SET state = ?, lifetime = ?, per_sec = ?, synced_at = ?, outfit = ?, version = version + 1 WHERE id = ? AND version = ?')
    .bind(JSON.stringify(state), ...columns(state), id, version)
    .run()
  return r.meta.changes === 1
}

interface BoardRow { id: number; name: string; cat: Cat; outfit: string; projected: number }

const PROJECTED = 'lifetime + per_sec * MAX(0, MIN(?1 - synced_at, 28800000)) / 1000.0'

const toLeader = (r: BoardRow, rank: number, me: boolean): LeaderRow =>
  ({ rank, name: r.name, cat: r.cat, outfit: JSON.parse(r.outfit), lifetime: r.projected, me })

export async function leaderboard(db: D1Database, now: number, playerId: number | null): Promise<LeaderboardResponse> {
  const { results } = await db
    .prepare(`SELECT id, name, cat, outfit, ${PROJECTED} AS projected FROM players ORDER BY projected DESC, id ASC LIMIT 50`)
    .bind(now)
    .all<BoardRow>()
  const top = results.map((r, i) => toLeader(r, i + 1, r.id === playerId))
  if (playerId === null) return { top, me: null }
  const mine = await db.prepare(`SELECT id, name, cat, outfit, ${PROJECTED} AS projected FROM players WHERE id = ?2`).bind(now, playerId).first<BoardRow>()
  if (!mine) return { top, me: null }
  const ahead = await db
    .prepare(`SELECT COUNT(*) AS n FROM players WHERE ${PROJECTED} > ?2 OR (${PROJECTED} = ?2 AND id < ?3)`)
    .bind(now, mine.projected, mine.id)
    .first<{ n: number }>()
  return { top, me: toLeader(mine, (ahead?.n ?? 0) + 1, true) }
}
