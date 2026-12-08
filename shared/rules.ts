export type Cat = 'black' | 'white'
export type ItemId = 'milk' | 'yarn' | 'neighbor' | 'mitten' | 'box' | 'moon' | 'castle'
export type Slot = 'head' | 'face' | 'neck'
export type CosmeticId = string
export type Shape =
  | 'flowerclip' | 'beanie' | 'pumpkin' | 'leafcrown' | 'bow' | 'beret' | 'sailorhat' | 'starband' | 'unicorn' | 'crown'
  | 'wizard' | 'halo'
  | 'roundglasses' | 'goggles' | 'catglasses' | 'sunglasses' | 'starglasses' | 'heartglasses' | 'divemask' | 'moonglasses'
  | 'visor' | 'monocle' | 'mask'
  | 'scarf' | 'snowpendant' | 'bandana' | 'vine' | 'bowtie' | 'necklace' | 'sailorcollar' | 'cape' | 'lei' | 'bell'
export type Owned = Partial<Record<ItemId, number>>

export interface Item { id: ItemId; icon: string; name: string; base: number; tap: number; auto: number }
export interface Cosmetic { id: CosmeticId; slot: Slot; name: string; stage: number | null; at: number | null; shape: Shape; color: string }
export interface StageInfo { n: number; name: string; accent: string; bg: [string, string] }

export const ITEMS: readonly Item[] = [
  { id: 'milk', icon: '🥛', name: 'นมอุ่นๆ', base: 15, tap: 1, auto: 0 },
  { id: 'yarn', icon: '🧶', name: 'ไหมพรม', base: 50, tap: 0, auto: 1 },
  { id: 'neighbor', icon: '🐾', name: 'เพื่อนแมวข้างบ้าน', base: 300, tap: 0, auto: 5 },
  { id: 'mitten', icon: '🧤', name: 'ถุงมือนุ่มนิ่ม', base: 1000, tap: 5, auto: 0 },
  { id: 'box', icon: '📦', name: 'กล่องกระดาษ', base: 2000, tap: 0, auto: 25 },
  { id: 'moon', icon: '🌙', name: 'หลังคาใต้แสงจันทร์', base: 15000, tap: 0, auto: 120 },
  { id: 'castle', icon: '🏯', name: 'ปราสาทแมว', base: 120000, tap: 0, auto: 600 },
]

export const STAGES: readonly StageInfo[] = [
  { n: 1, name: 'ชุดชมพูซากุระ', accent: '#ff8fb8', bg: ['#ffe3ee', '#fff6f9'] },
  { n: 2, name: 'ชุดฟ้าหิมะ', accent: '#6fb3e8', bg: ['#e3f0ff', '#f7fbff'] },
  { n: 3, name: 'ชุดส้มฟักทอง', accent: '#ff9a3c', bg: ['#fff0dc', '#fffaf2'] },
  { n: 4, name: 'ชุดเขียวป่า', accent: '#5cb85c', bg: ['#e6f7e4', '#f8fff6'] },
  { n: 5, name: 'ชุดม่วงลาเวนเดอร์', accent: '#9b7be0', bg: ['#efe8ff', '#fbf8ff'] },
  { n: 6, name: 'ชุดแดงเชอร์รี', accent: '#e5484d', bg: ['#ffe5e5', '#fff8f8'] },
  { n: 7, name: 'ชุดทะเลมิ้นต์', accent: '#2fc1b5', bg: ['#dff8f5', '#f6fffd'] },
  { n: 8, name: 'ชุดดาราราตรี', accent: '#5468e0', bg: ['#dfe3ff', '#f5f6ff'] },
  { n: 9, name: 'ชุดยูนิคอร์นพาสเทล', accent: '#c38bff', bg: ['#fdf0ff', '#f0fbff'] },
  { n: 10, name: 'ชุดทองราชา', accent: '#f4c542', bg: ['#fff6d6', '#fffdf3'] },
]

const STAGE_PIECES: readonly [Shape, string, Shape, string, Shape, string][] = [
  ['scarf', 'ผ้าพันคอชมพู', 'roundglasses', 'แว่นกลมชมพู', 'flowerclip', 'กิ๊บดอกซากุระ'],
  ['snowpendant', 'จี้เกล็ดหิมะ', 'goggles', 'แว่นสกีฟ้า', 'beanie', 'หมวกไหมพรมฟ้า'],
  ['bandana', 'ผ้าพันคอลายส้ม', 'catglasses', 'แว่นตาแมวส้ม', 'pumpkin', 'หมวกฟักทอง'],
  ['vine', 'สร้อยเถาวัลย์', 'sunglasses', 'แว่นกันแดดเขียว', 'leafcrown', 'มงกุฎใบไม้'],
  ['bowtie', 'โบว์ไทม่วง', 'starglasses', 'แว่นดาวม่วง', 'bow', 'โบว์ใหญ่ม่วง'],
  ['necklace', 'สร้อยเชอร์รี', 'heartglasses', 'แว่นหัวใจ', 'beret', 'หมวกเบเร่ต์แดง'],
  ['sailorcollar', 'ปกกะลาสี', 'divemask', 'หน้ากากดำน้ำมิ้นต์', 'sailorhat', 'หมวกกะลาสี'],
  ['cape', 'ผ้าคลุมดาว', 'moonglasses', 'แว่นพระจันทร์', 'starband', 'คาดผมดาว'],
  ['lei', 'พวงมาลัยรุ้ง', 'visor', 'แว่นไวเซอร์พาสเทล', 'unicorn', 'เขายูนิคอร์น'],
  ['bell', 'กระดิ่งทองคำ', 'monocle', 'แว่นข้างเดียวทองคำ', 'crown', 'มงกุฎทองคำ'],
]

const STAGE_TARGETS: readonly number[] = [
  200, 220_000, 2_700_000,
  13_000_000, 23_000_000, 33_000_000,
  340_000_000, 640_000_000, 940_000_000,
  1_500_000_000, 2_100_000_000, 2_700_000_000,
  3_400_000_000, 4_000_000_000, 4_700_000_000,
  6_200_000_000, 7_700_000_000, 9_200_000_000,
  10_000_000_000, 12_000_000_000, 13_000_000_000,
  15_000_000_000, 16_000_000_000, 18_000_000_000,
  20_000_000_000, 21_000_000_000, 23_000_000_000,
  25_000_000_000, 27_000_000_000, 29_000_000_000,
]

export const COSMETICS: readonly Cosmetic[] = [
  ...STAGE_PIECES.flatMap(([neck, neckName, face, faceName, head, headName], i) => {
    const stage = STAGES[i]
    const piece = (slot: Slot, shape: Shape, name: string, j: number): Cosmetic =>
      ({ id: `s${stage.n}-${slot}`, slot, name, stage: stage.n, at: STAGE_TARGETS[i * 3 + j], shape, color: stage.accent })
    return [piece('neck', neck, neckName, 0), piece('face', face, faceName, 1), piece('head', head, headName, 2)]
  }),
  { id: 'mask', slot: 'face', name: 'หน้ากากแมวขโมย', stage: null, at: null, shape: 'mask', color: '#6c4bb8' },
  { id: 'wizard', slot: 'head', name: 'หมวกพ่อมด', stage: null, at: null, shape: 'wizard', color: '#5b3fa0' },
  { id: 'halo', slot: 'head', name: 'วงแหวนนางฟ้า', stage: null, at: null, shape: 'halo', color: '#ffd84a' },
]

export const COUNTRY_CODES: readonly string[] = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT ' +
  'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG ' +
  'UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
).split(' ')
export const DEFAULT_COUNTRY = 'TH'

export function isCountry(x: unknown): x is string {
  return typeof x === 'string' && COUNTRY_CODES.includes(x)
}

export function flag(code: string): string {
  return String.fromCodePoint(...[...code].map(c => 0x1f1a5 + c.charCodeAt(0)))
}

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
export const SECOND_CAT_AUTO_MULT = 1.5
export const AWAY_NOTICE_MS = 60_000
export const SYNC_MIN_MS = 10_000
export const MAX_SYNC_EVENTS = 500
export const MAX_TAP_EVENT = 100_000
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

export function stagePieces(n: number): Cosmetic[] {
  return COSMETICS.filter(c => c.stage === n)
}

export function stageOf(cosmetics: readonly CosmeticId[]): number {
  const stage = STAGES.find(st => !stagePieces(st.n).every(c => cosmetics.includes(c.id)))
  return stage ? stage.n : STAGES.length + 1
}

export function stageForLifetime(lifetime: number): number {
  return stageOf(milestoneCosmetics(lifetime))
}

export function nextPiece(cosmetics: readonly CosmeticId[]): Cosmetic | null {
  return COSMETICS.find(c => c.stage !== null && !cosmetics.includes(c.id)) ?? null
}

export const CAT_NAMES: Record<Cat, string> = { black: 'นินิลเนียส', white: 'สโนว์แมน' }

export function currency(cat: Cat): '🐟' | '❄' {
  return cat === 'black' ? '🐟' : '❄'
}

const UNITS = [[1e33, 'Dc'], [1e30, 'No'], [1e27, 'Oc'], [1e24, 'Sp'], [1e21, 'Sx'], [1e18, 'Qi'], [1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const

export function fmt(n: number): string {
  const v = Math.floor(n)
  if (!Number.isFinite(v)) return '∞'
  for (const [size, unit] of UNITS) {
    if (v < size) continue
    const tenths = Math.floor(v / (size / 10))
    return (tenths >= 1000 ? String(Math.floor(tenths / 10)) : (tenths / 10).toFixed(1)) + unit
  }
  return String(v)
}
