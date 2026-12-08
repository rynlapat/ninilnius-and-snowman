import { SELF, env } from 'cloudflare:test'
import { expect, test } from 'vitest'
import type { JoinResponse, LeaderboardResponse, StateResponse, SyncResponse } from '../shared/api'
import type { GameEvent, GameState } from '../shared/sim'
import { stagePieces } from '../shared/rules'
import { hashToken } from './auth'
import { loadByToken, saveIfVersion } from './db'

const base = 'https://x/api'

function joinBody(body: Record<string, unknown>) {
  return SELF.fetch(`${base}/players`, { method: 'POST', body: JSON.stringify(body) })
}

function join(name: string, cat: string, country = 'TH') {
  return joinBody({ name, cat, country })
}

async function joined(name: string, cat = 'black', country = 'TH') {
  return (await (await join(name, cat, country)).json()) as JoinResponse
}

function sync(token: string, seq: number, events: GameEvent[]) {
  return SELF.fetch(`${base}/sync`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify({ seq, events }),
  })
}

function syncRaw(token: string, body: string) {
  return SELF.fetch(`${base}/sync`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body })
}

async function seed(name: string, change: (s: GameState) => void) {
  const row = await env.DB.prepare('SELECT state FROM players WHERE name_key = ?').bind(name.toLowerCase()).first<{ state: string }>()
  const state = JSON.parse(row!.state) as GameState
  change(state)
  await env.DB.prepare('UPDATE players SET state = ? WHERE name_key = ?').bind(JSON.stringify(state), name.toLowerCase()).run()
}

test('join returns token and state; state requires auth', async () => {
  const r = await join('นินิล', 'black')
  expect(r.status).toBe(201)
  const body = (await r.json()) as JoinResponse
  expect(body.state.cat).toBe('black')
  expect(body.token).toMatch(/^[0-9a-f]{64}$/)
  expect((await SELF.fetch(`${base}/state`)).status).toBe(401)
  const s = (await (await SELF.fetch(`${base}/state`, { headers: { authorization: `Bearer ${body.token}` } })).json()) as StateResponse
  expect(s.state.cat).toBe('black')
  expect(s.away).toBeNull()
})

test('validates and dedupes names', async () => {
  expect((await join('   ', 'black')).status).toBe(400)
  expect((await join('ก'.repeat(17), 'black')).status).toBe(400)
  expect((await join('น้ำใจ', 'white')).status).toBe(201)
  expect((await join('  น้ำใจ ', 'black')).status).toBe(409)
  expect((await join('Snow', 'white')).status).toBe(201)
  expect((await join('snow', 'white')).status).toBe(409)
  expect((await join('ผู้เล่นที่ชื่อยาวสิบหก'.slice(0, 16), 'black')).status).toBe(201)
  expect((await join('x', 'grey')).status).toBe(400)
  expect((await join('a\u0007b', 'black')).status).toBe(400)
})

test('sync applies taps under caps and persists', async () => {
  const { token } = await joined('tapper')
  const s = (await (await sync(token, 1, [{ type: 'tap', n: 1000, boosted: false }])).json()) as SyncResponse
  expect(s.state.balance).toBeLessThanOrEqual(201)
  expect(s.rejected).toBeGreaterThan(0)
  expect(s.state.seq).toBe(1)
  const again = (await (await SELF.fetch(`${base}/state`, { headers: { authorization: `Bearer ${token}` } })).json()) as StateResponse
  expect(again.state.seq).toBe(1)
})

test('buy without money is rejected', async () => {
  const { token } = await joined('broke')
  const s = (await (await sync(token, 1, [{ type: 'buy', item: 'milk' }])).json()) as SyncResponse
  expect(s.rejected).toBe(1)
  expect(s.state.owned.milk).toBeUndefined()
})

test('resending a batch is a no-op', async () => {
  const { token } = await joined('resender')
  await seed('resender', s => { s.balance = 100 })
  const first = (await (await sync(token, 1, [{ type: 'buy', item: 'milk' }])).json()) as SyncResponse
  expect(first.state.balance).toBe(85)
  const second = (await (await sync(token, 1, [{ type: 'buy', item: 'milk' }])).json()) as SyncResponse
  expect(second.state.balance).toBe(85)
  expect(second.state.owned.milk).toBe(1)
  expect(second.state.seq).toBe(1)
})

test('concurrent syncs never double apply', async () => {
  const { token } = await joined('twotabs')
  await seed('twotabs', s => { s.balance = 15 })
  await Promise.all([
    sync(token, 1, [{ type: 'buy', item: 'milk' }]),
    sync(token, 2, [{ type: 'buy', item: 'milk' }]),
  ])
  const s = (await (await SELF.fetch(`${base}/state`, { headers: { authorization: `Bearer ${token}` } })).json()) as StateResponse
  expect(s.state.owned.milk).toBe(1)
  expect(s.state.balance).toBeGreaterThanOrEqual(0)
  expect(s.state.balance).toBeLessThan(15)
})

test('stale writes are refused', async () => {
  const { token } = await joined('staletab')
  const stale = (await loadByToken(env.DB, await hashToken(token)))!
  await seed('staletab', s => { s.balance = 15 })
  await sync(token, 1, [{ type: 'buy', item: 'milk' }])
  const old = JSON.parse(stale.state) as GameState
  old.balance = 999
  expect(await saveIfVersion(env.DB, stale.id, stale.version, old)).toBe(false)
  const s = (await (await SELF.fetch(`${base}/state`, { headers: { authorization: `Bearer ${token}` } })).json()) as StateResponse
  expect(s.state.owned.milk).toBe(1)
  expect(s.state.balance).toBeLessThan(15)
})

test('malformed bodies are 400', async () => {
  const { token } = await joined('fuzzer')
  const bad = [
    'not json',
    JSON.stringify({ seq: 1, events: 'nope' }),
    JSON.stringify({ seq: 1, events: [{ type: 'buy', item: 'rocket' }] }),
    JSON.stringify({ seq: 1, events: [{ type: 'tap', n: -1, boosted: false }] }),
    JSON.stringify({ seq: 1, events: [{ type: 'tap', n: 1.5, boosted: false }] }),
    JSON.stringify({ seq: 0, events: [] }),
    JSON.stringify({ seq: 1, events: Array.from({ length: 501 }, () => ({ type: 'tap', n: 1, boosted: false })) }),
  ]
  for (const body of bad) expect((await syncRaw(token, body)).status).toBe(400)
  expect((await sync('0'.repeat(64), 1, [])).status).toBe(401)
})

async function insertRaw(name: string, lifetime: number, perSec: number, syncedAt: number, country = 'TH') {
  await env.DB.prepare(
    'INSERT INTO players (name, name_key, token_hash, cat, state, lifetime, per_sec, synced_at, outfit, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(name, name.toLowerCase(), `hash-${name}`, 'white', '{}', lifetime, perSec, syncedAt, JSON.stringify({ neck: 's1-neck' }), country).run()
}

function boardRaw(token?: string, query = '') {
  const headers: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {}
  return SELF.fetch(`${base}/leaderboard${query}`, { headers })
}

async function board(token?: string, query = '') {
  return (await (await boardRaw(token, query)).json()) as LeaderboardResponse
}

test('leaderboard ranks by projected lifetime', async () => {
  const now = Date.now()
  await insertRaw('steady', 5000, 0, now)
  await insertRaw('idler', 1000, 10, now - 3600_000)
  await insertRaw('small', 2000, 0, now)
  const b = await board()
  expect(b.top.slice(0, 3).map(r => r.name)).toEqual(['idler', 'steady', 'small'])
  expect(b.top[0].rank).toBe(1)
  expect(b.top[0].lifetime).toBeGreaterThanOrEqual(37_000)
  expect(b.top[0].outfit).toEqual({ neck: 's1-neck' })
  expect(b.me).toBeNull()
})

test('leaderboard includes me outside top 50', async () => {
  await env.DB.prepare('DELETE FROM players').run()
  const now = Date.now()
  for (let i = 0; i < 55; i++) await insertRaw(`p${i}`, 1000 + i, 0, now)
  const { token } = await joined('latecomer', 'white')
  const b = await board(token)
  expect(b.top).toHaveLength(50)
  expect(b.top.some(r => r.me)).toBe(false)
  expect(b.me?.rank).toBe(56)
  expect(b.me?.name).toBe('latecomer')
  expect(b.me?.me).toBe(true)
})

test('leaderboard projection caps at 8h', async () => {
  await insertRaw('sleeper', 0, 1, Date.now() - 72 * 3600_000)
  const b = await board()
  expect(b.top.find(r => r.name === 'sleeper')?.lifetime).toBe(8 * 3600)
})

test('geo uses cf.country with TH fallback', async () => {
  const jp = await SELF.fetch(`${base}/geo`, { cf: { country: 'JP' } })
  expect(await jp.json()).toEqual({ country: 'JP' })
  const t1 = await SELF.fetch(`${base}/geo`, { cf: { country: 'T1' } })
  expect(await t1.json()).toEqual({ country: 'TH' })
})

test('invalid countries are rejected', async () => {
  for (const country of ['ZZ', 'th', 'THA']) expect((await join(`c-${country}`, 'black', country)).status).toBe(400)
  expect((await joinBody({ name: 'nocountry', cat: 'black' })).status).toBe(400)
  const { token } = await joined('mover')
  expect((await sync(token, 1, [{ type: 'country', code: 'ZZ' }])).status).toBe(400)
  const s = (await (await sync(token, 1, [{ type: 'country', code: 'JP' }])).json()) as SyncResponse
  expect(s.state.country).toBe('JP')
  const row = await env.DB.prepare('SELECT country FROM players WHERE name_key = ?').bind('mover').first<{ country: string }>()
  expect(row?.country).toBe('JP')
})

test('country leaderboard ranks within the country', async () => {
  await env.DB.prepare('DELETE FROM players').run()
  const now = Date.now()
  for (let i = 0; i < 55; i++) await insertRaw(`jp${i}`, 1_000_000 + i, 0, now, 'JP')
  await insertRaw('th300', 300, 0, now)
  await insertRaw('th200', 200, 0, now)
  await insertRaw('th100', 100, 0, now)
  const { token } = await joined('thai', 'black', 'TH')
  const local = await board(token, '?scope=country')
  expect(local.scope).toBe('country')
  expect(local.country).toBe('TH')
  expect(local.top).toHaveLength(4)
  expect(local.top.every(r => r.country === 'TH')).toBe(true)
  expect(local.me?.rank).toBe(4)
  expect((await board(token, '?scope=world')).me?.rank).toBe(59)
  expect((await board(undefined, '?scope=country&country=JP')).top).toHaveLength(50)
  expect((await boardRaw(undefined, '?scope=country')).status).toBe(400)
  expect((await boardRaw(token, '?scope=country&country=ZZ')).status).toBe(400)
  expect((await boardRaw(token, '?scope=country&country=jp')).status).toBe(400)
})

test('leaderboard rows carry stage badge from stored lifetime', async () => {
  await insertRaw('badge', stagePieces(1)[2].at!, 1_000_000, Date.now() - 3600_000)
  const b = await board()
  expect(b.top.find(r => r.name === 'badge')?.stage).toBe(2)
})

test('names cannot be invisible, bidi tricks or look-alikes of a taken name', async () => {
  expect((await join('Mochi', 'black')).status).toBe(201)
  for (const bad of ['\u200B\u200B', '\u3164', '\u202Egnp.exe', 'a\u2066b', 'Z' + '\u0301'.repeat(5), 'a\uD800b']) {
    expect((await join(bad, 'black')).status).toBe(400)
  }
  expect((await join('Mochi\u200D', 'black')).status).toBe(409)
  expect((await join('Ｍｏｃｈｉ', 'black')).status).toBe(409)
  expect((await join('👨‍👩‍👧', 'white')).status).toBe(201)
})

test('oversized bodies are refused and wrong methods get 405', async () => {
  const big = JSON.stringify({ name: 'big', cat: 'black', country: 'TH', pad: 'x'.repeat(70_000) })
  expect((await SELF.fetch(`${base}/players`, { method: 'POST', body: big })).status).toBe(413)
  const wrong = await SELF.fetch(`${base}/sync`)
  expect(wrong.status).toBe(405)
  expect(wrong.headers.get('allow')).toBe('POST')
  expect((await SELF.fetch(`${base}/nope`)).status).toBe(404)
})
