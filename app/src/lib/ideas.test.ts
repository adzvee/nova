import { expect, test } from 'vitest'
import { IDEAS } from './ideas'; import { parse } from './parse'; import { make } from './make'; import { fresh, title, sched, brief } from './model'
test('ideas read right', () => { IDEAS.forEach(([c, a]) => a.forEach(s => { const p = parse(s, '2027-01-01'), g = make(p, fresh()); console.log('#', s, '|', title(g), '|', sched(g), '|', g.size ? g.size.n + g.size.unit : '', '|', brief(g), '|', p.ask || '', g.ic || '', g.sh || ''); expect(title(g)).not.toMatch(/undefined|NaN/) })) })
