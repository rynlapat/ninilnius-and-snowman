import { COSMETICS, STAGES, stagePieces, type CosmeticId } from '../../shared/rules'

export const SEEN_KEY = 'nn-sn-seen-v2'

export interface Seen { cosmetics: string[]; stages: number[] }

export function celebrations(cosmetics: readonly CosmeticId[], seen: Seen): { items: CosmeticId[]; stages: number[] } {
  return {
    items: cosmetics.filter(id => !seen.cosmetics.includes(id)),
    stages: STAGES.map(st => st.n).filter(n => !seen.stages.includes(n) && stagePieces(n).every(c => cosmetics.includes(c.id))),
  }
}

export type Show = { kind: 'item'; id: CosmeticId } | { kind: 'stage'; n: number }

export function queue(cosmetics: readonly CosmeticId[], seen: Seen): Show[] {
  const found = celebrations(cosmetics, seen)
  const have = new Set(seen.cosmetics)
  const done = (n: number) => stagePieces(n).every(c => have.has(c.id))
  const stage = (n: number): Show => ({ kind: 'stage', n })
  const shows: Show[] = found.stages.filter(done).map(stage)
  for (const id of found.items) {
    shows.push({ kind: 'item', id })
    have.add(id)
    const n = COSMETICS.find(c => c.id === id)?.stage
    if (n && found.stages.includes(n) && done(n)) shows.push(stage(n))
  }
  return shows
}
