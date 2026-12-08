import { expect, test } from 'vitest'
import { simulate } from './simulate'

test('stage pacing matches the spec', () => {
  const { stageDoneAt } = simulate({ days: 9 })
  const minutes = stageDoneAt[0] / 60_000
  const days = stageDoneAt[9] / 86_400_000
  expect(minutes).toBeLessThan(30)
  expect(days).toBeGreaterThanOrEqual(5)
  expect(days).toBeLessThanOrEqual(7)
})
