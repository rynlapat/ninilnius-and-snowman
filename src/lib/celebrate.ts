import { STAGES, stagePieces, type CosmeticId } from '../../shared/rules'

export interface Seen { cosmetics: string[]; stages: number[] }

export function celebrations(cosmetics: readonly CosmeticId[], seen: Seen): { items: CosmeticId[]; stages: number[] } {
  return {
    items: cosmetics.filter(id => !seen.cosmetics.includes(id)),
    stages: STAGES.map(st => st.n).filter(n => !seen.stages.includes(n) && stagePieces(n).every(c => cosmetics.includes(c.id))),
  }
}
