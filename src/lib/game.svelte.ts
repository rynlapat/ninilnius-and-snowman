import type { GeoResponse, JoinResponse, LeaderboardResponse, StateResponse, SyncResponse } from '../../shared/api'
import { DEFAULT_COUNTRY, MAX_SYNC_EVENTS, MAX_TAP_EVENT, SYNC_MIN_MS, isCountry, type Cat, type CosmeticId, type ItemId, type Slot } from '../../shared/rules'
import { advance, applyEvents, goldenVisible, parseEvent, rebase, type GameEvent, type GameState, type Who } from '../../shared/sim'
import { api } from './api'
import { SEEN_KEY } from './celebrate'

export interface KeyValue { get(k: string): string | null; set(k: string, v: string): void; remove(k: string): void }

interface Batch { seq: number; count: number }
interface Saved { token: string; seq: number; pending: GameEvent[]; server: GameState | null; offset: number; batch: Batch | null }

const KEY = 'nn-sn-v1'

export class GameClient {
  state = $state<GameState | null>(null)
  status = $state<'ok' | 'offline' | 'capped'>('ok')
  away = $state<number | null>(null)
  joined = $state(false)
  pending: GameEvent[] = []

  #fetch: typeof fetch
  #storage: KeyValue
  #now: () => number
  #token: string | null = null
  #seq = 0
  #offset = 0
  #server: GameState | null = null
  #batch: Batch | null = null
  #lastSend = -Infinity
  #inflight: Promise<void> | null = null

  constructor(opts: { fetch: typeof fetch; storage: KeyValue; now: () => number }) {
    this.#fetch = opts.fetch
    this.#storage = opts.storage
    this.#now = opts.now
    try {
      const saved = JSON.parse(this.#storage.get(KEY) ?? 'null') as Partial<Saved> | null
      if (typeof saved?.token === 'string' && saved.token) {
        const raw: unknown[] = Array.isArray(saved.pending) ? saved.pending : []
        const pending = raw.map(parseEvent).filter((e): e is GameEvent => e !== null)
        const b = saved.batch
        this.#token = saved.token
        this.#seq = Number.isSafeInteger(saved.seq) ? saved.seq! : 0
        this.pending = pending
        this.#server = saved.server && typeof saved.server === 'object' ? saved.server : null
        this.#offset = Number.isFinite(saved.offset) ? saved.offset! : 0
        const batchOk = b && pending.length === raw.length && Number.isSafeInteger(b.seq) && Number.isSafeInteger(b.count) && b.count > 0 && b.count <= pending.length
        this.#batch = batchOk ? b : null
      }
    } catch {
      this.#storage.remove(KEY)
    }
  }

  serverNow(): number {
    return this.#now() + this.#offset
  }

  get hasToken(): boolean {
    return this.#token !== null
  }

  async join(name: string, cat: Cat, country: string): Promise<'ok' | 'name_taken' | 'invalid' | 'offline'> {
    const r = await api<JoinResponse>(this.#fetch, '/api/players', { method: 'POST', body: JSON.stringify({ name, cat, country }) })
    if (!r.ok) return r.status === 409 ? 'name_taken' : r.status === 400 ? 'invalid' : 'offline'
    this.#storage.remove(SEEN_KEY)
    this.#token = r.data.token
    this.#seq = 0
    this.#batch = null
    this.pending = []
    this.#accept(r.data.state, r.data.serverNow)
    this.joined = true
    this.status = 'ok'
    return 'ok'
  }

  async load(): Promise<void> {
    if (!this.#token) {
      this.joined = false
      return
    }
    const r = await api<StateResponse>(this.#fetch, '/api/state', {}, this.#token)
    if (r.ok) {
      this.#accept(r.data.state, r.data.serverNow)
      this.away = r.data.away !== null && r.data.away >= 1 ? r.data.away : null
      this.status = 'ok'
      this.joined = true
    } else if (r.status === 401) {
      this.#logout()
    } else {
      this.status = 'offline'
      try {
        if (this.#server) this.state = rebase(this.#server, this.pending, this.serverNow())
      } catch {
        this.#server = null
      }
      this.joined = this.state !== null
    }
  }

  tick(): void {
    if (!this.state) return
    advance(this.state, this.serverNow())
    void this.flush()
  }

  tap(): number {
    if (!this.state) return 0
    const now = this.serverNow()
    advance(this.state, now)
    const before = this.state.lifetime
    const boosted = now < this.state.boostUntil
    const last = this.pending.length > (this.#batch?.count ?? 0) ? this.pending[this.pending.length - 1] : null
    if (last?.type === 'tap' && last.boosted === boosted && last.n < MAX_TAP_EVENT) last.n++
    else this.pending.push({ type: 'tap', n: 1, boosted })
    applyEvents(this.state, [{ type: 'tap', n: 1, boosted }], now)
    this.#save()
    return this.state.lifetime - before
  }

  buy(item: ItemId): void {
    this.#act({ type: 'buy', item })
  }

  claimGolden(): void {
    if (!this.state || !goldenVisible(this.state, this.serverNow())) return
    this.#act({ type: 'golden', id: this.state.golden.id })
    void this.flush(true)
  }

  equip(who: Who, slot: Slot, cosmetic: CosmeticId | null): void {
    this.#act({ type: 'equip', who, slot, cosmetic })
  }

  setFront(who: Who): void {
    this.#act({ type: 'front', who })
  }

  setCountry(code: string): Promise<void> {
    this.#act({ type: 'country', code })
    return this.flush(true)
  }

  flush(force = false, keepalive = false): Promise<void> {
    if (this.#inflight) return force ? this.#inflight.then(() => this.flush(true, keepalive)) : this.#inflight
    if (!this.#token || this.pending.length === 0) return Promise.resolve()
    if (!force && this.#now() - this.#lastSend < SYNC_MIN_MS) return Promise.resolve()
    this.#batch ??= { seq: this.#seq + 1, count: Math.min(this.pending.length, MAX_SYNC_EVENTS) }
    this.#save()
    this.#lastSend = this.#now()
    this.#inflight = this.#send(this.#batch, keepalive).finally(() => {
      this.#inflight = null
    })
    return this.#inflight
  }

  async leaderboard(scope: 'world' | 'country'): Promise<LeaderboardResponse | null> {
    const query = scope === 'country' && this.state ? `scope=country&country=${this.state.country}` : `scope=${scope}`
    const r = await api<LeaderboardResponse>(this.#fetch, `/api/leaderboard?${query}`, {}, this.#token)
    return r.ok ? r.data : null
  }

  async geo(): Promise<string> {
    const r = await api<GeoResponse>(this.#fetch, '/api/geo', {})
    return r.ok && isCountry(r.data?.country) ? r.data.country : DEFAULT_COUNTRY
  }

  async #send(batch: Batch, keepalive: boolean): Promise<void> {
    const body = JSON.stringify({ seq: batch.seq, events: this.pending.slice(0, batch.count) })
    const r = await api<SyncResponse>(this.#fetch, '/api/sync', { method: 'POST', body, keepalive }, this.#token)
    if (r.ok) {
      this.#accept(r.data.state, r.data.serverNow)
      this.status = r.data.capped ? 'capped' : 'ok'
    } else if (r.status === 401) {
      this.#logout()
    } else if (r.status === 400) {
      this.pending.splice(0, batch.count)
      this.#batch = null
      this.#save()
      await this.load()
    } else if (r.status !== 409) {
      this.status = 'offline'
    }
  }

  #act(e: GameEvent): void {
    if (!this.state) return
    this.pending.push(e)
    applyEvents(this.state, [e], this.serverNow())
    this.#save()
  }

  #accept(server: GameState, serverNow: number): void {
    if (this.#batch && server.seq >= this.#batch.seq) {
      this.pending.splice(0, this.#batch.count)
      this.#batch = null
    }
    this.#seq = Math.max(this.#seq, server.seq)
    if (this.#server && server.syncedAt < this.#server.syncedAt) return this.#save()
    this.#offset = serverNow - this.#now()
    this.#server = server
    this.state = rebase(server, this.pending, this.serverNow())
    this.#save()
  }

  #logout(): void {
    this.#storage.remove(KEY)
    this.#token = null
    this.#server = null
    this.#batch = null
    this.pending = []
    this.state = null
    this.joined = false
  }

  #save(): void {
    if (!this.#token) return
    const saved: Saved = { token: this.#token, seq: this.#seq, pending: this.pending, server: this.#server, offset: this.#offset, batch: this.#batch }
    this.#storage.set(KEY, JSON.stringify(saved))
  }
}
