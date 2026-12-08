import { expect, test } from 'vitest'
import { ITEMS, cost, fmt, milestoneCosmetics, perSec, perTap } from './rules'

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
  expect(milestoneCosmetics(6000)).toEqual(['scarf', 'glasses', 'bell'])
  expect(milestoneCosmetics(1e12)).not.toContain('mask')
})

test('fmt', () => {
  expect(fmt(999.9)).toBe('999')
  expect(fmt(1500)).toBe('1.5K')
  expect(fmt(250000)).toBe('250K')
  expect(fmt(3.2e9)).toBe('3.2B')
})
