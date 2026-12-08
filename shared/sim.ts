import {
  BOOST_MS, BOOST_MULT, COSMETICS, GOLDEN_DROP_CHANCE, GOLDEN_GRACE_MS, GOLDEN_MAX_MS, GOLDEN_MIN_MS,
  GOLDEN_VISIBLE_MS, ITEMS, MAX_TAP_EVENT, OFFLINE_CAP_MS, TAP_BURST_PER_SEC, TAP_DAY_MAX, TAP_HOUR_MAX,
  THAI_OFFSET_MS, cost, isCountry, milestoneCosmetics, perSec, perTap, stageOf,
  type Cat, type CosmeticId, type ItemId, type Owned, type Slot,
} from './rules'

export type Who = 'main' | 'second'
export type Outfit = Partial<Record<Slot, CosmeticId>>

export interface GameState {
  cat: Cat
  country: string
  balance: number
  lifetime: number
  owned: Owned
  cosmetics: CosmeticId[]
  outfits: Record<Who, Outfit>
  secondCat: boolean
  front: Who
  lastAt: number
  syncedAt: number
  seq: number
  boostFrom: number
  boostUntil: number
  boostTapsLeft: number
  golden: { id: number; at: number }
  tapTokens: number
  tapAt: number
  hour: { key: number; counts: number[] }
  day: { key: number; count: number }
}

export type GameEvent =
  | { type: 'tap'; n: number; boosted: boolean }
  | { type: 'buy'; item: ItemId }
  | { type: 'golden'; id: number }
  | { type: 'equip'; who: Who; slot: Slot; cosmetic: CosmeticId | null }
  | { type: 'front'; who: Who }
  | { type: 'country'; code: string }

export type Rng = () => number

const HIDDEN = Number.MAX_SAFE_INTEGER
const minuteKey = (now: number) => Math.floor(now / 60_000)
const dayKey = (now: number) => Math.floor((now + THAI_OFFSET_MS) / 86_400_000)
const nextGoldenAt = (now: number, rng: Rng) => now + GOLDEN_MIN_MS + rng() * (GOLDEN_MAX_MS - GOLDEN_MIN_MS)

export function newState(cat: Cat, country: string, now: number, rng: Rng): GameState {
  return {
    cat,
    country,
    balance: 0,
    lifetime: 0,
    owned: {},
    cosmetics: [],
    outfits: { main: {}, second: {} },
    secondCat: false,
    front: 'main',
    lastAt: now,
    syncedAt: now,
    seq: 0,
    boostFrom: 0,
    boostUntil: 0,
    boostTapsLeft: 0,
    golden: { id: 1, at: nextGoldenAt(now, rng) },
    tapTokens: TAP_BURST_PER_SEC,
    tapAt: now,
    hour: { key: minuteKey(now), counts: [] },
    day: { key: dayKey(now), count: 0 },
  }
}

function unlock(s: GameState) {
  for (const id of milestoneCosmetics(s.lifetime)) {
    if (s.cosmetics.includes(id)) continue
    s.cosmetics.push(id)
    const slot = COSMETICS.find(c => c.id === id)!.slot
    s.outfits.main[slot] = id
    s.outfits.second[slot] = id
  }
  s.secondCat = stageOf(s.cosmetics) > 1
}

function credit(s: GameState, amount: number) {
  s.balance += amount
  s.lifetime += amount
  unlock(s)
}

export function advance(s: GameState, now: number): number {
  const from = s.lastAt
  const to = Math.min(now, s.syncedAt + OFFLINE_CAP_MS)
  let earned = 0
  if (to > from) {
    const boosted = Math.max(0, Math.min(to, s.boostUntil) - Math.max(from, s.boostFrom)) / 1000
    earned = perSec(s.owned, s.secondCat) * ((to - from) / 1000 + boosted * (BOOST_MULT - 1))
    credit(s, earned)
  }
  s.lastAt = Math.max(s.lastAt, now)
  return earned
}

export function rollGolden(s: GameState, now: number, rng: Rng): void {
  s.golden = { id: s.golden.id + 1, at: nextGoldenAt(now, rng) }
}

export function goldenVisible(s: GameState, now: number): boolean {
  return s.golden.at <= now && now < s.golden.at + GOLDEN_VISIBLE_MS
}

function tap(s: GameState, n: number, boosted: boolean, now: number) {
  if (now > s.tapAt) {
    s.tapTokens = Math.min(TAP_HOUR_MAX, s.tapTokens + (TAP_BURST_PER_SEC * (now - s.tapAt)) / 1000)
    s.tapAt = now
  }
  const minute = minuteKey(now)
  const shift = Math.min(60, Math.max(0, minute - s.hour.key))
  s.hour = { key: Math.max(minute, s.hour.key), counts: [...Array<number>(shift).fill(0), ...(s.hour.counts ?? [])].slice(0, 60) }
  if (s.day.key !== dayKey(now)) s.day = { key: dayKey(now), count: 0 }
  const hourLeft = TAP_HOUR_MAX - s.hour.counts.reduce((a, b) => a + b, 0)
  const dayLeft = TAP_DAY_MAX - s.day.count
  const credited = Math.max(0, Math.min(n, Math.floor(s.tapTokens), hourLeft, dayLeft))
  s.tapTokens -= credited
  s.hour.counts[0] = (s.hour.counts[0] ?? 0) + credited
  s.day.count += credited
  const boostedCount = boosted && s.boostUntil > s.syncedAt ? Math.min(credited, s.boostTapsLeft) : 0
  s.boostTapsLeft -= boostedCount
  credit(s, perTap(s.owned) * (credited + boostedCount * (BOOST_MULT - 1)))
  return { rejected: n - credited, capped: credited < n && credited === dayLeft }
}

function claimGolden(s: GameState, id: number, now: number, rng?: Rng): boolean {
  const { golden } = s
  if (id !== golden.id || now < golden.at || now > golden.at + GOLDEN_VISIBLE_MS + GOLDEN_GRACE_MS) return false
  s.boostFrom = now
  s.boostUntil = now + BOOST_MS
  s.boostTapsLeft = (TAP_BURST_PER_SEC * BOOST_MS) / 1000
  if (!rng) {
    s.golden = { id: golden.id, at: HIDDEN }
    return true
  }
  if (rng() < GOLDEN_DROP_CHANCE) {
    const locked = COSMETICS.filter(c => c.at === null && !s.cosmetics.includes(c.id))
    if (locked.length) {
      s.cosmetics.push(locked[Math.floor(rng() * locked.length)].id)
      unlock(s)
    }
  }
  rollGolden(s, now, rng)
  return true
}

function apply(s: GameState, e: GameEvent, now: number, rng?: Rng): { rejected: number; capped: boolean } {
  const ok = { rejected: 0, capped: false }
  const no = { rejected: 1, capped: false }
  switch (e.type) {
    case 'tap':
      return tap(s, e.n, e.boosted, now)
    case 'buy': {
      const item = ITEMS.find(it => it.id === e.item)
      if (!item) return no
      const c = cost(item, s.owned)
      if (s.balance < c) return no
      s.balance -= c
      s.owned[item.id] = (s.owned[item.id] ?? 0) + 1
      return ok
    }
    case 'golden':
      return claimGolden(s, e.id, now, rng) ? ok : no
    case 'equip': {
      if (e.who === 'second' && !s.secondCat) return no
      if (e.cosmetic === null) {
        delete s.outfits[e.who][e.slot]
        return ok
      }
      const c = COSMETICS.find(x => x.id === e.cosmetic)
      if (!c || c.slot !== e.slot || !s.cosmetics.includes(c.id)) return no
      s.outfits[e.who][e.slot] = c.id
      return ok
    }
    case 'front':
      if (e.who === 'second' && !s.secondCat) return no
      s.front = e.who
      return ok
    case 'country':
      if (!isCountry(e.code)) return no
      s.country = e.code
      return ok
    default:
      return no
  }
}

export const isOneOf = <T extends string>(list: readonly T[], x: unknown): x is T => list.includes(x as T)
const WHO: readonly Who[] = ['main', 'second']
const SLOTS: readonly Slot[] = ['head', 'face', 'neck']
const ITEM_IDS = ITEMS.map(it => it.id)
const COSMETIC_IDS = COSMETICS.map(c => c.id)

export function parseEvent(x: unknown): GameEvent | null {
  if (!x || typeof x !== 'object') return null
  const e = x as Record<string, unknown>
  switch (e.type) {
    case 'tap':
      if (Number.isInteger(e.n) && (e.n as number) >= 0 && (e.n as number) <= MAX_TAP_EVENT && typeof e.boosted === 'boolean')
        return { type: 'tap', n: e.n as number, boosted: e.boosted }
      break
    case 'buy':
      if (isOneOf(ITEM_IDS, e.item)) return { type: 'buy', item: e.item }
      break
    case 'golden':
      if (Number.isSafeInteger(e.id) && (e.id as number) > 0) return { type: 'golden', id: e.id as number }
      break
    case 'equip':
      if (isOneOf(WHO, e.who) && isOneOf(SLOTS, e.slot) && (e.cosmetic === null || isOneOf(COSMETIC_IDS, e.cosmetic)))
        return { type: 'equip', who: e.who, slot: e.slot, cosmetic: e.cosmetic }
      break
    case 'front':
      if (isOneOf(WHO, e.who)) return { type: 'front', who: e.who }
      break
    case 'country':
      if (isCountry(e.code)) return { type: 'country', code: e.code }
      break
  }
  return null
}

export function applyEvents(s: GameState, events: GameEvent[], now: number, rng?: Rng): { rejected: number; capped: boolean } {
  advance(s, now)
  let rejected = 0
  let capped = false
  for (const e of events) {
    const r = apply(s, e, now, rng)
    rejected += r.rejected
    capped ||= r.capped
  }
  return { rejected, capped }
}

export function rebase(server: GameState, unsent: GameEvent[], now: number): GameState {
  const local = structuredClone(server)
  applyEvents(local, unsent, now)
  return local
}
