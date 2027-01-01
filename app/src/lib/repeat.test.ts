import { expect, it } from 'vitest'
import { place } from './make'
import { parse } from './parse'
const p = (t: string, at: 'week' | 'month') => { const r = place(parse(t), at); return [r.p.how, r.p.every ?? null, r.at] }
it('places and chores come round again, on the page they were added from', () => {
  for (const t of ['Go to church', 'Visit grandma', 'Sort my laundry', 'Clean out the fridge', 'Submit my timesheet']) expect(p(t, 'week')).toEqual(['times', 'week', 'week'])
  for (const t of ['Visit a new café', 'Try a new café', 'Plan a night out with friends', 'Go on a solo date', 'Try a new recipe']) expect(p(t, 'month')).toEqual(['times', 'month', 'month'])
})
it('things with an ending still happen once', () => {
  for (const t of ['Finish my essay', 'Renew my passport', 'Fix my bike', 'Clear out my wardrobe']) expect(p(t, 'month')).toEqual(['finish', null, 'month'])
  expect(p('Plan a party by 15 March', 'month').slice(0, 2)).toEqual(['finish', null])
})
