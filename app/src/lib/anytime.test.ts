import { expect, it } from 'vitest'
import { IDEAS } from './ideas'
import { fresh, onPage, pageOf, type Goal } from './model'
import { make } from './make'
import { parse } from './parse'
const g = (x: Partial<Goal>): Goal => ({ id: 'a', tpl: 'x', how: 'times', n: 1, unit: '', every: 'week', start: '', ...x })
it('each kind of goal has one home', () => {
  expect(pageOf(g({}))).toBe(1); expect(pageOf(g({ every: 'month' }))).toBe(2); expect(pageOf(g({ every: 'day' }))).toBe(0); expect(pageOf(g({ soft: 1 }))).toBe(3); expect(pageOf(g({ how: 'open', every: null }))).toBe(3)
  for (const every of ['week', 'month', 'year', null] as const) expect(pageOf(g({ how: 'under', n: 2, every }))).toBe(-1)
  expect(pageOf(g({ how: 'under', n: 0, every: 'day' }))).toBe(0)
  const S = fresh(); S.goals = [g({ id: '1', soft: 1 }), g({ id: '2', how: 'under', every: null, n: 2 }), g({ id: '3' })]; expect([1, 2, 3, -1].map(k => onPage(S, k as 1).map(x => x.id).join())).toEqual(['3', '', '1', '2']) })
it('limit ideas are limits, and no week or month idea is', () => { IDEAS.limit.forEach(s => { const r = parse(s); expect(r.how).toBe('under'); expect(r.said).toBeTruthy(); expect(r.n).toBeGreaterThan(0); expect(pageOf(make(r, fresh()))).toBe(-1) }); [...IDEAS.week, ...IDEAS.month].forEach(s => expect(parse(s).how).not.toBe('under')) })
it('anytime ideas have no number in them', () => IDEAS.any.forEach(s => { const r = parse(s); expect(['add', 'level', 'under']).not.toContain(r.how); expect(r.said).toBeFalsy(); expect(r.n || 1).toBe(1) }))
