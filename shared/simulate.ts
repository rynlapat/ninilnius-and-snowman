import { ITEMS, STAGES, cost, stageOf } from './rules'
import { advance, applyEvents, newState, type GameState } from './sim'

const SESSION_MS = 45 * 60_000
const GAP_MS = 12 * 3_600_000
const TAPS = 4

function bestBuy(s: GameState) {
  let best = null
  let bestValue = 0
  for (const it of ITEMS) {
    const value = (it.tap * TAPS + it.auto * (s.secondCat ? 1.5 : 1)) / cost(it, s.owned)
    if (value > bestValue) {
      best = it
      bestValue = value
    }
  }
  return best
}

export function simulate(opts: { days?: number } = {}): { stageDoneAt: number[] } {
  const t0 = Date.UTC(2026, 0, 1)
  const s = newState('black', 'TH', t0, () => 0.5)
  const stageDoneAt: number[] = STAGES.map(() => Infinity)
  const record = (now: number) => {
    const done = stageOf(s.cosmetics) - 1
    for (let i = 0; i < done; i++) if (stageDoneAt[i] === Infinity) stageDoneAt[i] = now - t0
  }
  for (let start = t0; start < t0 + (opts.days ?? 9) * 86_400_000; start += GAP_MS) {
    advance(s, start)
    record(start)
    for (let now = start; now < start + SESSION_MS; now += 1000) {
      s.syncedAt = now
      applyEvents(s, [{ type: 'tap', n: TAPS, boosted: false }], now)
      for (let it = bestBuy(s); it && cost(it, s.owned) <= s.balance; it = bestBuy(s)) {
        applyEvents(s, [{ type: 'buy', item: it.id }], now)
      }
      record(now)
    }
  }
  return { stageDoneAt }
}
