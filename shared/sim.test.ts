import { beforeEach, expect, test } from 'vitest'
import { stagePieces } from './rules'
import { advance, applyEvents, goldenVisible, newState, rebase, type GameState } from './sim'

const rng = () => 0.5
const t0 = Date.UTC(2026, 11, 8, 3)
let s: GameState

beforeEach(() => {
  s = newState('black', 'TH', t0, rng)
})

test('new state starts empty with a golden fish scheduled', () => {
  expect(s.balance).toBe(0)
  expect(s.golden).toEqual({ id: 1, at: t0 + 120_000 })
  expect(s.seq).toBe(0)
})

test('auto income accrues and caps 8h after last sync', () => {
  s.owned = { yarn: 10 }
  expect(advance(s, t0 + 1000)).toBe(10)
  expect(advance(s, t0 + 30 * 3600_000)).toBeCloseTo(10 * (8 * 3600 - 1))
})

test('taps limited by burst tokens', () => {
  const r = applyEvents(s, [{ type: 'tap', n: 500, boosted: false }], t0 + 10_000)
  expect(s.balance).toBe(220)
  expect(r.rejected).toBe(280)
})

test('first taps right after joining are credited', () => {
  applyEvents(s, [{ type: 'tap', n: 3, boosted: false }], t0)
  expect(s.balance).toBe(3)
})

test('tap bank refills at 20 per second up to the hourly cap', () => {
  const r = applyEvents(s, [{ type: 'tap', n: 100_000, boosted: false }], t0 + 3600_000)
  expect(100_000 - r.rejected).toBe(18_000)
  expect(applyEvents(s, [{ type: 'tap', n: 100, boosted: false }], t0 + 3600_000 + 5_000).rejected).toBe(100)
})

test('hour and day caps', () => {
  const tapAt = (min: number) => applyEvents(s, [{ type: 'tap', n: 2_000, boosted: false }], t0 + min * 60_000)
  for (let m = 1; m < 60; m++) tapAt(m)
  expect(s.day.count).toBe(18_000)
  expect(tapAt(60).rejected).toBe(2_000)
  let r = { rejected: 0, capped: false }
  for (let m = 61; m <= 300; m++) r = tapAt(m)
  expect(s.day.count).toBe(30_000)
  expect(r.capped).toBe(true)
})

test('hourly cap is a rolling hour, not the clock hour', () => {
  const end = t0 + 3600_000 - 1000
  applyEvents(s, [{ type: 'tap', n: 18_000, boosted: false }], end)
  expect(applyEvents(s, [{ type: 'tap', n: 1_000, boosted: false }], end + 2000).rejected).toBe(1_000)
  expect(applyEvents(s, [{ type: 'tap', n: 1_000, boosted: false }], end + 3600_000).rejected).toBe(0)
})

test('a saved state from before the rolling hour still taps', () => {
  const old = s as unknown as { hour: unknown }
  old.hour = { key: 499_000, count: 17_000 }
  expect(applyEvents(s, [{ type: 'tap', n: 20, boosted: false }], t0 + 1000).rejected).toBe(0)
})

test('day cap resets at Thai midnight', () => {
  const nearMidnight = Date.UTC(2026, 11, 8, 16, 59)
  const a = newState('white', 'TH', nearMidnight - 3600_000 * 3, rng)
  applyEvents(a, [{ type: 'tap', n: 30_000, boosted: false }], nearMidnight - 70 * 60_000)
  applyEvents(a, [{ type: 'tap', n: 10, boosted: false }], nearMidnight + 2 * 60_000)
  expect(a.day.count).toBe(10)
})

test('buy needs enough balance', () => {
  s.balance = 14
  expect(applyEvents(s, [{ type: 'buy', item: 'milk' }], t0).rejected).toBe(1)
  s.balance = 15
  applyEvents(s, [{ type: 'buy', item: 'milk' }], t0)
  expect(s.owned.milk).toBe(1)
  expect(s.balance).toBe(0)
})

test('golden fish window, boost and boosted taps', () => {
  const at = s.golden.at
  expect(applyEvents(s, [{ type: 'golden', id: 1 }], at - 1, rng).rejected).toBe(1)
  applyEvents(s, [{ type: 'golden', id: 1 }], at + 1000, rng)
  expect(s.boostUntil).toBe(at + 11_000)
  expect(s.golden.id).toBe(2)
  s.tapTokens = 1000
  applyEvents(s, [{ type: 'tap', n: 300, boosted: true }], at + 5000)
  expect(s.balance).toBe(200 * 7 + 100)
})

test('golden fish too late is rejected', () => {
  expect(applyEvents(s, [{ type: 'golden', id: 1 }], s.golden.at + 11_001, rng).rejected).toBe(1)
})

test('golden fish drop awards a golden-only cosmetic', () => {
  applyEvents(s, [{ type: 'golden', id: 1 }], s.golden.at, () => 0)
  expect(s.cosmetics.filter(c => ['mask', 'wizard', 'halo'].includes(c))).toHaveLength(1)
})

test('client golden claim without rng hides the fish', () => {
  const at = s.golden.at
  applyEvents(s, [{ type: 'golden', id: 1 }], at)
  expect(goldenVisible(s, at + 1)).toBe(false)
  expect(s.boostUntil).toBe(at + 10_000)
})

test('boosted auto income during boost window', () => {
  s.owned = { yarn: 1 }
  s.boostFrom = t0
  s.boostUntil = t0 + 10_000
  expect(advance(s, t0 + 20_000)).toBe(10 * 7 + 10)
})

test('cosmetics unlock and second cat arrives at 3', () => {
  s.lifetime = stagePieces(1)[2].at! - 1
  s.balance = 0
  s.owned = { yarn: 1 }
  advance(s, t0 + 1000)
  expect(s.cosmetics).toEqual(['s1-neck', 's1-face', 's1-head'])
  expect(s.secondCat).toBe(true)
  const outfit = { neck: 's1-neck', face: 's1-face', head: 's1-head' }
  expect(s.outfits.main).toEqual(outfit)
  expect(s.outfits.second).toEqual(outfit)
})

test('auto equip replaces only that slot', () => {
  s.cosmetics = ['s1-neck', 's1-face', 's1-head', 'wizard']
  s.outfits.main = { head: 'wizard', face: 's1-face' }
  s.lifetime = stagePieces(2)[0].at! - 1
  s.owned = { yarn: 1 }
  advance(s, t0 + 1000)
  expect(s.outfits.main).toEqual({ head: 'wizard', face: 's1-face', neck: 's2-neck' })
})

test('golden pieces do not equip or bring the second cat', () => {
  s.cosmetics = ['s1-neck', 's1-face']
  applyEvents(s, [{ type: 'golden', id: 1 }], s.golden.at, () => 0)
  expect(s.cosmetics).toContain('mask')
  expect(s.secondCat).toBe(false)
  expect(s.outfits.main.face).toBeUndefined()
})

test('country event validates', () => {
  applyEvents(s, [{ type: 'country', code: 'JP' }], t0)
  expect(s.country).toBe('JP')
  expect(applyEvents(s, [{ type: 'country', code: 'ZZ' }], t0).rejected).toBe(1)
  expect(applyEvents(s, [{ type: 'country', code: 'jp' }], t0).rejected).toBe(1)
  expect(s.country).toBe('JP')
})

test('equip rules', () => {
  expect(applyEvents(s, [{ type: 'equip', who: 'main', slot: 'neck', cosmetic: 's1-neck' }], t0).rejected).toBe(1)
  s.cosmetics = ['s1-neck']
  expect(applyEvents(s, [{ type: 'equip', who: 'main', slot: 'head', cosmetic: 's1-neck' }], t0).rejected).toBe(1)
  applyEvents(s, [{ type: 'equip', who: 'main', slot: 'neck', cosmetic: 's1-neck' }], t0)
  expect(s.outfits.main.neck).toBe('s1-neck')
  expect(applyEvents(s, [{ type: 'equip', who: 'second', slot: 'neck', cosmetic: 's1-neck' }], t0).rejected).toBe(1)
  applyEvents(s, [{ type: 'equip', who: 'main', slot: 'neck', cosmetic: null }], t0)
  expect(s.outfits.main.neck).toBeUndefined()
})

test('front needs the second cat', () => {
  expect(applyEvents(s, [{ type: 'front', who: 'second' }], t0).rejected).toBe(1)
  s.secondCat = true
  applyEvents(s, [{ type: 'front', who: 'second' }], t0)
  expect(s.front).toBe('second')
})

test('rebase replays unsent events on a copy', () => {
  const server = structuredClone(s)
  server.balance = 100
  const local = rebase(server, [{ type: 'buy', item: 'milk' }], t0)
  expect(local.balance).toBe(85)
  expect(server.balance).toBe(100)
})
