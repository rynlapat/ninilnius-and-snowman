import { expect, test } from 'vitest'
import { stagePieces } from '../../shared/rules'
import { celebrations } from './celebrate'

const one = stagePieces(1).map(c => c.id)
const two = stagePieces(2).map(c => c.id)

test('celebrations queue every new piece and stage once', () => {
  const first = celebrations([...one, two[0]], { cosmetics: [], stages: [] })
  expect(first).toEqual({ items: [...one, two[0]], stages: [1] })
  const seen = { cosmetics: [...one, two[0]], stages: [1] }
  expect(celebrations([...one, ...two], seen)).toEqual({ items: [two[1], two[2]], stages: [2] })
  const golden = celebrations([...one, 'mask'], { cosmetics: one, stages: [] })
  expect(golden).toEqual({ items: ['mask'], stages: [1] })
  expect(celebrations([...one, 'mask'], { cosmetics: [...one, 'mask'], stages: [1] })).toEqual({ items: [], stages: [] })
})
