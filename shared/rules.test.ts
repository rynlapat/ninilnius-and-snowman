import { expect, test } from 'vitest'
import {
  COSMETICS, COUNTRY_CODES, ITEMS, cost, flag, fmt, isCountry, milestoneCosmetics, nextPiece, perSec, perTap,
  stageForLifetime, stageOf, stagePieces,
} from './rules'

test('cost grows 15% per owned and rounds up', () => {
  const milk = ITEMS[0]
  expect(cost(milk, {})).toBe(15)
  expect(cost(milk, { milk: 1 })).toBe(18)
  expect(cost(ITEMS[6], { castle: 2 })).toBe(Math.ceil(120000 * 1.15 ** 2))
})

test('rates', () => {
  expect(perTap({})).toBe(1)
  expect(perTap({ milk: 2, mitten: 1 })).toBe(8)
  expect(perSec({ yarn: 2, neighbor: 1 }, false)).toBe(7)
  expect(perSec({ yarn: 2, neighbor: 1 }, true)).toBe(10.5)
})

test('milestones', () => {
  expect(milestoneCosmetics(199)).toEqual([])
  expect(milestoneCosmetics(stagePieces(1)[2].at!)).toEqual(['s1-neck', 's1-face', 's1-head'])
  expect(milestoneCosmetics(1e15)).toHaveLength(30)
  expect(milestoneCosmetics(1e15)).not.toContain('mask')
})

test('stage table is 10 stages of neck, face, head with rising targets', () => {
  for (let n = 1; n <= 10; n++) expect(stagePieces(n).map(c => c.slot)).toEqual(['neck', 'face', 'head'])
  const ats = COSMETICS.filter(c => c.stage !== null).map(c => c.at!)
  expect(ats[0]).toBe(200)
  for (let i = 1; i < ats.length; i++) expect(ats[i]).toBeGreaterThan(ats[i - 1])
  expect(new Set(COSMETICS.map(c => c.id)).size).toBe(33)
})

test('no shape repeats across stage pieces', () => {
  const shapes = COSMETICS.filter(c => c.stage !== null).map(c => c.shape)
  expect(new Set(shapes).size).toBe(30)
})

test('stage progress helpers', () => {
  expect(stageOf([])).toBe(1)
  expect(stageOf(['s1-neck', 's1-face', 's1-head', 'mask'])).toBe(2)
  expect(stageOf(milestoneCosmetics(1e15))).toBe(11)
  expect(stageForLifetime(stagePieces(1)[2].at! - 1)).toBe(1)
  expect(nextPiece(['s1-neck'])?.id).toBe('s1-face')
  expect(nextPiece(milestoneCosmetics(1e15))).toBeNull()
})

test('countries', () => {
  expect(isCountry('TH')).toBe(true)
  expect(isCountry('th')).toBe(false)
  expect(isCountry('ZZ')).toBe(false)
  expect(isCountry('THA')).toBe(false)
  expect(COUNTRY_CODES).toHaveLength(249)
  expect(flag('TH')).toBe('🇹🇭')
})

test('fmt', () => {
  expect(fmt(999.9)).toBe('999')
  expect(fmt(1500)).toBe('1.5K')
  expect(fmt(250000)).toBe('250K')
  expect(fmt(3.2e9)).toBe('3.2B')
  expect(fmt(1_050)).toBe('1.0K')
  expect(fmt(99_950)).toBe('99.9K')
  expect(fmt(999_999)).toBe('999K')
  expect(fmt(1_000_000)).toBe('1.0M')
  expect(fmt(999_999_999_999)).toBe('999B')
  expect(fmt(1e15)).toBe('1.0Qa')
  expect(fmt(1.5e18)).toBe('1.5Qi')
  expect(fmt(Infinity)).toBe('∞')
})
