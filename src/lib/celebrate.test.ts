import { expect, test } from 'vitest'
import { stagePieces } from '../../shared/rules'
import { celebrations, queue } from './celebrate'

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

test('queue puts each stage overlay right after its last new piece', () => {
  const three = stagePieces(3).map(c => c.id)
  const shows = queue([...one, ...two, three[0]], { cosmetics: [], stages: [] })
  expect(shows).toEqual([
    ...one.map(id => ({ kind: 'item', id })),
    { kind: 'stage', n: 1 },
    ...two.map(id => ({ kind: 'item', id })),
    { kind: 'stage', n: 2 },
    { kind: 'item', id: three[0] },
  ])
})

test('queue shows a pending stage whose pieces were already seen first', () => {
  const shows = queue([...one, two[0]], { cosmetics: one, stages: [] })
  expect(shows).toEqual([{ kind: 'stage', n: 1 }, { kind: 'item', id: two[0] }])
})
