import { perSec, type Cat } from '../shared/rules'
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
