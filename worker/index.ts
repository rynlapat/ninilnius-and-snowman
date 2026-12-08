import type { ApiError, GeoResponse, JoinResponse, StateResponse, SyncResponse } from '../shared/api'
import {
  AWAY_NOTICE_MS, DEFAULT_COUNTRY, GOLDEN_GRACE_MS, GOLDEN_VISIBLE_MS, MAX_SYNC_EVENTS, isCountry, type Cat,
} from '../shared/rules'
import { advance, applyEvents, isOneOf, newState, parseEvent, rollGolden, type GameEvent, type GameState } from '../shared/sim'
import { bearer, hashToken, newToken } from './auth'
import { insertPlayer, leaderboard, loadById, loadByToken, saveIfVersion, type PlayerRow } from './db'
import { normalizeName } from './names'

const RETRIES = 3
const MAX_BODY = 65_536
const ROUTES: Record<string, string> = {
  '/api/players': 'POST', '/api/state': 'GET', '/api/sync': 'POST', '/api/geo': 'GET', '/api/leaderboard': 'GET',
}

class HttpError extends Error {
  constructor(readonly status: number, readonly code: ApiError['error']) {
    super(code)
  }
}

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } })

const invalid = () => new HttpError(400, 'invalid')

async function body(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text()
  if (text.length > MAX_BODY) throw new HttpError(413, 'invalid')
  try {
    const data: unknown = JSON.parse(text)
    if (data && typeof data === 'object' && !Array.isArray(data)) return data as Record<string, unknown>
  } catch {}
  throw invalid()
}

function parseSync(b: Record<string, unknown>): { seq: number; events: GameEvent[] } {
  const { seq, events } = b
  if (!Number.isSafeInteger(seq) || (seq as number) < 1) throw invalid()
  if (!Array.isArray(events) || events.length > MAX_SYNC_EVENTS) throw invalid()
  const parsed = events.map(parseEvent)
  if (!parsed.every((e): e is GameEvent => e !== null)) throw invalid()
  return { seq: seq as number, events: parsed }
}

function geo(req: Request): string {
  const country = req.cf?.country
  return isCountry(country) ? country : DEFAULT_COUNTRY
}

async function authed(req: Request, env: Env): Promise<PlayerRow> {
  const token = bearer(req)
  const row = token ? await loadByToken(env.DB, await hashToken(token)) : null
  if (!row) throw new HttpError(401, 'unauthorized')
  return row
}

async function syncPlayer(env: Env, first: PlayerRow, seq: number | null, events: GameEvent[], country: string): Promise<SyncResponse> {
  let row: PlayerRow | null = first
  for (let attempt = 0; attempt < RETRIES && row; attempt++) {
    const now = Date.now()
    const state = JSON.parse(row.state) as GameState
    if (seq !== null && seq <= state.seq) return { state, serverNow: now, away: null, rejected: 0, capped: false }
    state.country ||= country
    const auto = advance(state, now)
    const away = now - state.syncedAt > AWAY_NOTICE_MS ? auto : null
    const { rejected, capped } = applyEvents(state, events, now, Math.random)
    if (now > state.golden.at + GOLDEN_VISIBLE_MS + GOLDEN_GRACE_MS) rollGolden(state, now, Math.random)
    state.syncedAt = now
    if (seq !== null) state.seq = seq
    if (await saveIfVersion(env.DB, row.id, row.version, state)) return { state, serverNow: now, away, rejected, capped }
    row = await loadById(env.DB, row.id)
  }
  throw new HttpError(409, 'conflict')
}

async function joinPlayer(req: Request, env: Env): Promise<Response> {
  const b = await body(req)
  const name = normalizeName(b.name)
  if (!name || !isOneOf<Cat>(['black', 'white'], b.cat) || !isCountry(b.country)) throw invalid()
  const now = Date.now()
  const token = newToken()
  const state = newState(b.cat, b.country, now, Math.random)
  const result = await insertPlayer(env.DB, { ...name, tokenHash: await hashToken(token), state })
  if (result === 'taken') throw new HttpError(409, 'name_taken')
  return json({ token, state, serverNow: now } satisfies JoinResponse, 201)
}

async function route(req: Request, env: Env, path: string): Promise<Response> {
  if (req.method === 'POST' && path === '/api/players') return joinPlayer(req, env)
  if (req.method === 'GET' && path === '/api/state') {
    const { state, serverNow, away } = await syncPlayer(env, await authed(req, env), null, [], geo(req))
    return json({ state, serverNow, away } satisfies StateResponse)
  }
  if (req.method === 'POST' && path === '/api/sync') {
    const row = await authed(req, env)
    const { seq, events } = parseSync(await body(req))
    return json(await syncPlayer(env, row, seq, events, geo(req)))
  }
  if (req.method === 'GET' && path === '/api/geo') return json({ country: geo(req) } satisfies GeoResponse)
  if (req.method === 'GET' && path === '/api/leaderboard') {
    const token = bearer(req)
    const row = token ? await loadByToken(env.DB, await hashToken(token)) : null
    const params = new URL(req.url).searchParams
    let country: string | null = null
    if (params.get('scope') === 'country') {
      const asked = params.get('country')
      if (asked !== null && !isCountry(asked)) throw invalid()
      country = asked ?? row?.country ?? null
      if (!country) throw invalid()
    }
    return json(await leaderboard(env.DB, Date.now(), row?.id ?? null, country))
  }
  if (ROUTES[path]) return json({ error: 'invalid' } satisfies ApiError, 405, { allow: ROUTES[path] })
  return json({ error: 'invalid' } satisfies ApiError, 404)
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req)
    try {
      return await route(req, env, path)
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code } satisfies ApiError, e.status)
      throw e
    }
  },
} satisfies ExportedHandler<Env>
