import { beforeEach, expect, test } from 'vitest'
import { advance, applyEvents, goldenVisible, newState, type GameState } from '../../shared/sim'
import { GameClient, type KeyValue } from './game.svelte'

const KEY = 'nn-sn-v1'
const t0 = Date.UTC(2026, 11, 8, 3)
let now = t0

function memory(): KeyValue & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, get: k => data.get(k) ?? null, set: (k, v) => void data.set(k, v), remove: k => void data.delete(k) }
}

function fakeServer(skew = 0) {
  const players = new Map<string, GameState>()
  const seen: number[] = []
  const sizes: number[] = []
  const keepalive: boolean[] = []
  const ctl = { down: false, loseReply: false, gate: null as Promise<void> | null }
  const clock = () => now + skew
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status })
  const fetchFn = async (input: RequestInfo | URL, init?: RequestInit) => {
    if (ctl.down) return json({}, 503)
    const url = String(input)
    const body = init?.body ? JSON.parse(String(init.body)) : null
    if (url.endsWith('/api/players')) {
      const token = `t${players.size}`
      players.set(token, newState(body.cat, body.country ?? 'TH', clock(), () => 0.5))
      return json({ token, state: players.get(token), serverNow: clock() }, 201)
    }
    const token = new Headers(init?.headers).get('authorization')?.slice(7) ?? ''
    const s = players.get(token)
    if (!s) return json({ error: 'unauthorized' }, 401)
    if (url.includes('/api/leaderboard')) {
      const params = new URL(url, 'http://x').searchParams
      return json({ scope: params.get('scope'), country: params.get('country'), top: [], me: null })
    }
    if (url.endsWith('/api/state')) {
      advance(s, clock())
      s.syncedAt = clock()
      return json({ state: s, serverNow: clock(), away: null })
    }
    if (ctl.gate) await ctl.gate
    seen.push(body.seq)
    sizes.push(body.events.length)
    keepalive.push(Boolean(init?.keepalive))
    let r = { rejected: 0, capped: false }
    if (body.seq > s.seq) {
      r = applyEvents(s, body.events, clock(), () => 0.5)
      s.syncedAt = clock()
      s.seq = body.seq
    }
    if (ctl.loseReply) {
      ctl.loseReply = false
      throw new TypeError('connection lost')
    }
    return json({ state: s, serverNow: clock(), away: null, ...r })
  }
  return { fetchFn, players, seen, sizes, keepalive, ctl }
}

function client(server: ReturnType<typeof fakeServer>, storage = memory()) {
  return new GameClient({ fetch: server.fetchFn as typeof fetch, storage, now: () => now })
}

beforeEach(() => {
  now = t0
})

test('join stores token and state', async () => {
  const storage = memory()
  const c = client(fakeServer(), storage)
  expect(await c.join('มิว', 'white', 'JP')).toBe('ok')
  expect(c.joined).toBe(true)
  expect(c.state?.cat).toBe('white')
  expect(c.state?.country).toBe('JP')
  expect(JSON.parse(storage.data.get(KEY)!).token).toBe('t0')
})

test('tap is optimistic and batched', async () => {
  const c = client(fakeServer())
  await c.join('a', 'black', 'TH')
  c.tap(); c.tap(); c.tap()
  expect(c.state?.balance).toBe(3)
  expect(c.pending).toHaveLength(1)
  expect(c.pending[0]).toEqual({ type: 'tap', n: 3, boosted: false })
})

test('flush rebases unsent events', async () => {
  const server = fakeServer()
  const c = client(server)
  await c.join('a', 'black', 'TH')
  c.tap(); c.tap(); c.tap()
  let release = () => {}
  server.ctl.gate = new Promise(r => { release = r })
  const p = c.flush(true)
  c.tap(); c.tap()
  release()
  await p
  expect(server.players.get('t0')?.balance).toBe(3)
  expect(c.pending).toEqual([{ type: 'tap', n: 2, boosted: false }])
  expect(c.state?.balance).toBe(5)
})

test('uses server clock offset', async () => {
  const c = client(fakeServer(3 * 3600_000))
  await c.join('a', 'black', 'TH')
  const due = c.state!.golden.at
  now = due - 3 * 3600_000 + 1
  expect(goldenVisible(c.state!, c.serverNow())).toBe(true)
  expect(goldenVisible(c.state!, now)).toBe(false)
})

test('keeps pending events across reload and retries after failure', async () => {
  const server = fakeServer()
  const storage = memory()
  const c = client(server, storage)
  await c.join('a', 'black', 'TH')
  c.tap()
  server.ctl.down = true
  await c.flush(true)
  expect(c.status).toBe('offline')
  expect(JSON.parse(storage.data.get(KEY)!).pending).toHaveLength(1)
  server.ctl.down = false
  now += 1000
  const again = client(server, storage)
  await again.load()
  expect(again.state?.balance).toBe(1)
  await again.flush(true)
  expect(server.seen).toEqual([1])
  expect(server.players.get('t0')?.balance).toBe(1)
  expect(again.pending).toHaveLength(0)
  expect(again.status).toBe('ok')
})

test('offline reload still has the last state', async () => {
  const server = fakeServer()
  const storage = memory()
  const c = client(server, storage)
  await c.join('a', 'black', 'TH')
  c.tap()
  server.ctl.down = true
  const again = client(server, storage)
  await again.load()
  expect(again.joined).toBe(true)
  expect(again.status).toBe('offline')
  expect(again.state?.balance).toBe(1)
})

test('401 logs out', async () => {
  const server = fakeServer()
  const storage = memory()
  const c = client(server, storage)
  await c.join('a', 'black', 'TH')
  server.players.clear()
  await c.load()
  expect(c.joined).toBe(false)
  expect(storage.data.has(KEY)).toBe(false)
})

test('lost reply then more taps then retry keeps everything', async () => {
  const server = fakeServer()
  const c = client(server)
  await c.join('a', 'black', 'TH')
  c.tap(); c.tap(); c.tap()
  server.ctl.loseReply = true
  await c.flush(true)
  expect(server.players.get('t0')?.balance).toBe(3)
  c.tap(); c.tap()
  await c.flush(true)
  await c.flush(true)
  expect(server.players.get('t0')?.balance).toBe(5)
  expect(c.state?.balance).toBe(5)
  expect(c.pending).toHaveLength(0)
})

test('reload after a lost reply does not count the batch twice', async () => {
  const server = fakeServer()
  const storage = memory()
  const c = client(server, storage)
  await c.join('a', 'black', 'TH')
  for (let i = 0; i < 10; i++) c.tap()
  server.ctl.loseReply = true
  await c.flush(true)
  now += 1000
  const again = client(server, storage)
  await again.load()
  expect(again.state?.balance).toBe(10)
  for (let i = 0; i < 4; i++) again.tap()
  await again.flush(true)
  expect(server.players.get('t0')?.balance).toBe(14)
  expect(again.state?.balance).toBe(14)
})

test('batches are capped and keepalive is only for the hidden-tab flush', async () => {
  const server = fakeServer()
  const c = client(server)
  await c.join('a', 'black', 'TH')
  for (let i = 0; i < 600; i++) c.setFront('main')
  await c.flush(true)
  await c.flush(true, true)
  expect(server.sizes).toEqual([500, 100])
  expect(server.keepalive).toEqual([false, true])
  expect(c.pending).toHaveLength(0)
})

test('setCountry is optimistic and synced', async () => {
  const server = fakeServer()
  const c = client(server)
  await c.join('a', 'black', 'TH')
  const sent = c.setCountry('JP')
  expect(c.state?.country).toBe('JP')
  await sent
  expect(server.players.get('t0')?.country).toBe('JP')
  expect(c.pending).toHaveLength(0)
})

test('country leaderboard asks for the local country', async () => {
  const c = client(fakeServer())
  await c.join('a', 'black', 'TH')
  c.setCountry('JP')
  expect((await c.leaderboard('country'))?.country).toBe('JP')
  expect((await c.leaderboard('world'))?.country).toBeNull()
})
