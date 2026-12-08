export type Cat = 'black' | 'white'
export type ItemId = 'milk' | 'yarn' | 'neighbor' | 'mitten' | 'box' | 'moon' | 'castle'
export type Slot = 'head' | 'face' | 'neck'
export type CosmeticId =
  | 'scarf' | 'glasses' | 'bell' | 'beanie' | 'star' | 'ribbon' | 'crown' | 'flower' | 'mask' | 'wizard' | 'halo'
export type Owned = Partial<Record<ItemId, number>>

export interface Item { id: ItemId; icon: string; name: string; base: number; tap: number; auto: number }
export interface Cosmetic { id: CosmeticId; slot: Slot; name: string; at: number | null }

export const ITEMS: readonly Item[] = [
  { id: 'milk', icon: '🥛', name: 'นมอุ่นๆ', base: 15, tap: 1, auto: 0 },
  { id: 'yarn', icon: '🧶', name: 'ไหมพรม', base: 50, tap: 0, auto: 1 },
  { id: 'neighbor', icon: '🐾', name: 'เพื่อนแมวข้างบ้าน', base: 300, tap: 0, auto: 5 },
  { id: 'mitten', icon: '🧤', name: 'ถุงมือนุ่มนิ่ม', base: 1000, tap: 5, auto: 0 },
  { id: 'box', icon: '📦', name: 'กล่องกระดาษ', base: 2000, tap: 0, auto: 25 },
  { id: 'moon', icon: '🌙', name: 'หลังคาใต้แสงจันทร์', base: 15000, tap: 0, auto: 120 },
  { id: 'castle', icon: '🏯', name: 'ปราสาทแมว', base: 120000, tap: 0, auto: 600 },
]

export const COSMETICS: readonly Cosmetic[] = [
  { id: 'scarf', slot: 'neck', name: 'ผ้าพันคอแดง', at: 200 },
  { id: 'glasses', slot: 'face', name: 'แว่นกลม', at: 1500 },
  { id: 'bell', slot: 'neck', name: 'กระดิ่งทอง', at: 6000 },
  { id: 'beanie', slot: 'head', name: 'หมวกไหมพรม', at: 25000 },
  { id: 'star', slot: 'face', name: 'แว่นดาว', at: 120000 },
  { id: 'ribbon', slot: 'head', name: 'โบว์ชมพู', at: 500000 },
  { id: 'crown', slot: 'head', name: 'มงกุฎ', at: 2500000 },
  { id: 'flower', slot: 'neck', name: 'พวงมาลัยดอกไม้', at: 10000000 },
  { id: 'mask', slot: 'face', name: 'หน้ากากแมวขโมย', at: null },
  { id: 'wizard', slot: 'head', name: 'หมวกพ่อมด', at: null },
  { id: 'halo', slot: 'head', name: 'วงแหวนนางฟ้า', at: null },
]

export const OFFLINE_CAP_MS = 28_800_000
export const BOOST_MS = 10_000
export const BOOST_MULT = 7
export const GOLDEN_VISIBLE_MS = 8_000
export const GOLDEN_GRACE_MS = 3_000
export const GOLDEN_MIN_MS = 60_000
export const GOLDEN_MAX_MS = 180_000
export const GOLDEN_DROP_CHANCE = 0.1
export const TAP_BURST_PER_SEC = 20
export const TAP_HOUR_MAX = 18_000
export const TAP_DAY_MAX = 30_000
export const SECOND_CAT_AT = 3
export const SECOND_CAT_AUTO_MULT = 1.5
export const AWAY_NOTICE_MS = 60_000
export const SYNC_MIN_MS = 10_000
export const MAX_SYNC_EVENTS = 500
export const LEADERBOARD_POLL_MS = 30_000
export const NAME_MAX = 16
export const THAI_OFFSET_MS = 25_200_000

const count = (owned: Owned, id: ItemId) => owned[id] ?? 0

export function cost(item: Item, owned: Owned): number {
  return Math.ceil(item.base * 1.15 ** count(owned, item.id))
}

export function perTap(owned: Owned): number {
  return 1 + ITEMS.reduce((n, it) => n + it.tap * count(owned, it.id), 0)
}

export function perSec(owned: Owned, secondCat: boolean): number {
  const base = ITEMS.reduce((n, it) => n + it.auto * count(owned, it.id), 0)
  return secondCat ? base * SECOND_CAT_AUTO_MULT : base
}

export function milestoneCosmetics(lifetime: number): CosmeticId[] {
  return COSMETICS.filter(c => c.at !== null && c.at <= lifetime).map(c => c.id)
}

export function currency(cat: Cat): '🐟' | '❄' {
  return cat === 'black' ? '🐟' : '❄'
}

export function fmt(n: number): string {
  const v = Math.floor(n)
  for (const [size, unit] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (v >= size) return (v / size).toFixed(v >= size * 100 ? 0 : 1) + unit
  }
  return String(v)
}
