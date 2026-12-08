import { perSec, stageForLifetime, type Cat } from '../shared/rules'
import type { LeaderRow, LeaderboardResponse } from '../shared/api'
import type { GameState } from '../shared/sim'

export interface PlayerRow { id: number; name: string; cat: Cat; state: string; version: number; country: string }

const columns = (s: GameState) => [s.lifetime, perSec(s.owned, s.secondCat), s.syncedAt, JSON.stringify(s.outfits.main), s.country] as const

export async function insertPlayer(
  db: D1Database,
  p: { name: string; key: string; tokenHash: string; state: GameState },
): Promise<'ok' | 'taken'> {
  try {
    await db
      .prepare('INSERT INTO players (name, name_key, token_hash, cat, state, lifetime, per_sec, synced_at, outfit, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(p.name, p.key, p.tokenHash, p.state.cat, JSON.stringify(p.state), ...columns(p.state))
      .run()
    return 'ok'
  } catch (e) {
    if (String(e).includes('UNIQUE')) return 'taken'
    throw e
  }
}

export function loadByToken(db: D1Database, hash: string): Promise<PlayerRow | null> {
  return db.prepare('SELECT id, name, cat, state, version, country FROM players WHERE token_hash = ?').bind(hash).first<PlayerRow>()
}

export function loadById(db: D1Database, id: number): Promise<PlayerRow | null> {
  return db.prepare('SELECT id, name, cat, state, version, country FROM players WHERE id = ?').bind(id).first<PlayerRow>()
}

export async function saveIfVersion(db: D1Database, id: number, version: number, state: GameState): Promise<boolean> {
  const r = await db
    .prepare('UPDATE players SET state = ?, lifetime = ?, per_sec = ?, synced_at = ?, outfit = ?, country = ?, version = version + 1 WHERE id = ? AND version = ?')
    .bind(JSON.stringify(state), ...columns(state), id, version)
    .run()
  return r.meta.changes === 1
}

interface BoardRow { id: number; name: string; cat: Cat; outfit: string; country: string; stored: number; projected: number }

const PROJECTED = 'lifetime + per_sec * MAX(0, MIN(?1 - synced_at, 28800000)) / 1000.0'

const BOARD = `SELECT id, name, cat, outfit, country, lifetime AS stored, ${PROJECTED} AS projected FROM players`

const toLeader = (r: BoardRow, rank: number, me: boolean): LeaderRow => ({
  rank,
  name: r.name,
  cat: r.cat,
  outfit: JSON.parse(r.outfit),
  lifetime: r.projected,
  me,
  country: r.country,
  stage: stageForLifetime(r.stored),
})

export async function leaderboard(db: D1Database, now: number, playerId: number | null, country: string | null): Promise<LeaderboardResponse> {
  const scope = { scope: country ? 'country' : 'world', country } as const
  const only = country ? [country] : []
  const { results } = await db
    .prepare(`${BOARD} ${country ? 'WHERE country = ?2' : ''} ORDER BY projected DESC, id ASC LIMIT 50`)
    .bind(now, ...only)
    .all<BoardRow>()
  const top = results.map((r, i) => toLeader(r, i + 1, r.id === playerId))
  if (playerId === null) return { ...scope, top, me: null }
  const mine = await db.prepare(`${BOARD} WHERE id = ?2`).bind(now, playerId).first<BoardRow>()
  if (!mine || (country && mine.country !== country)) return { ...scope, top, me: null }
  const ahead = await db
    .prepare(`SELECT COUNT(*) AS n FROM players WHERE (${PROJECTED} > ?2 OR (${PROJECTED} = ?2 AND id < ?3)) ${country ? 'AND country = ?4' : ''}`)
    .bind(now, mine.projected, mine.id, ...only)
    .first<{ n: number }>()
  return { ...scope, top, me: toLeader(mine, (ahead?.n ?? 0) + 1, true) }
}
