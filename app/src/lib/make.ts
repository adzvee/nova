// A goal from what someone typed (see parse.ts), filled in with everything Nova can work out by itself.
import { guess } from '../art/art.js'
import { today } from './dates'
import type { Goal, State } from './model'
import type { Parsed } from './parse'
import { uuid } from './badges'
import { convert, unitOf } from './units'
const GYM = /\b(gym|work ?out|lift(?:ing)?|weights|strength|bench|squats?|deadlifts?|leg day|train(?:ing)?)\b/i
export const make = (p: Parsed, S: State, start = today()): Goal => {
  const g: Goal = { id: uuid(), tpl: p.tpl || '', how: p.how, n: p.n, unit: p.unit || '', every: p.every, start }
  if (p.on) g.on = p.on; if (p.by) g.by = p.by; if (p.size) g.size = p.size; if (p.thing) g.thing = p.thing; if (p.total) g.total = true; if (p.from != null) g.from = p.from; if (p.sh) g.sh = p.sh
  if (p.every === 'day' && p.how !== 'under') { g.ic = guess(p.tpl); if (!g.sh) g.sh = /\b(breakfast|morning|wake|make (?:my|the) bed)\b/i.test(p.tpl) ? 'am' : /\b(dinner|evening|night|before bed|sleep|bedtime)\b/i.test(p.tpl) ? 'pm' : 'day' }
  if (g.how === 'add' && g.every === 'day' && /\bwater\b/i.test(g.tpl) && unitOf(g.unit)?.fam === 'vol' && ![...S.goals, ...S.past].some(x => x.id === 'water')) { g.id = 'water'; g.ic = 'water'; g.label = 'Water'; if (g.unit === 'ml') { g.n = convert(g.n!, 'ml', 'L'); g.unit = 'L' } }
  if (GYM.test(g.tpl)) g.kind = 'workout'
  return g }
