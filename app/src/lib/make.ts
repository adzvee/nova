// A goal from what someone typed (see parse.ts), filled in with everything Nova can work out by itself.
import { guess } from '../art/art.js'
import { today } from './dates'
import type { Goal, State } from './model'
import type { Parsed } from './parse'
import { uuid } from './badges'
import { convert, unitOf, withU } from './units'
const GYM = /\b(gym|work ?out|lift(?:ing)?|weights|strength|bench|squats?|deadlifts?|leg day|train(?:ing)?)\b/i
export const make = (p: Parsed, S: State, start = today()): Goal => {
  const g: Goal = { id: uuid(), tpl: p.tpl || '', how: p.how, n: p.n, unit: p.unit || '', every: p.every, start }
  if (p.on) g.on = p.on; if (p.by) g.by = p.by; if (p.size) g.size = p.size; if (p.thing) g.thing = p.thing; if (p.total) g.total = true; if (p.from != null) g.from = p.from; if (p.sh) g.sh = p.sh
  if (p.every === 'day') { g.ic = guess(p.tpl); if (!g.sh) g.sh = /\b(breakfast|morning|wake|make (?:my|the) bed)\b/i.test(p.tpl) ? 'am' : /\b(dinner|evening|night|before bed|sleep|bedtime)\b/i.test(p.tpl) ? 'pm' : 'day' }
  if (g.how === 'add' && g.every === 'day' && /\bwater\b/i.test(g.tpl) && unitOf(g.unit)?.fam === 'vol' && ![...S.goals, ...S.past].some(x => x.id === 'water')) { g.id = 'water'; g.ic = 'water'; g.label = 'Water'; if (g.unit === 'ml') { g.n = convert(g.n!, 'ml', 'L'); g.unit = 'L' } }
  if (GYM.test(g.tpl)) g.kind = 'workout'
  return g }

// The page decides how often. What someone typed only wins when they actually typed a time, like "a month".
export type At = 'day' | 'week' | 'month'
export const place = (p0: Parsed, at: At): { p: Parsed; at: At; bad?: boolean } => {
  const p = { ...p0 }, every = p.every as At
  if (p.how === 'level') { const to = p.said === 'week' ? 'week' : p.said === 'month' || p.said === 'year' ? 'month' : at; return { p: { ...p, every: null, ask: 'now' }, at: to, bad: to === 'day' } }
  delete p.ask
  if (at === 'day' && (!p.said || p.said === 'day' || p.on?.length)) { if (p.how === 'finish' || p.how === 'open') { p.how = 'times'; p.n = 1; p.unit = ''; delete p.thing } if (p.how === 'times') { p.n = p.on && p.said !== 'day' || p.unit === 'days' ? 1 : p.n || 1; if (p.unit === 'days') p.unit = '' } 
    // "walk 20 minutes" is one tap, like any daily. Longer ones, like 3 hours of studying, add up through the day
    if (p.how === 'add' && unitOf(p.unit)?.fam === 'time' && convert(p.n!, p.unit, 'min') <= 60) { p.size = { n: p.n!, unit: p.unit }; p.tpl = p.tpl.replace('{n}', withU(p.n!, p.unit)); p.how = 'times'; p.n = 1; p.unit = '' }
    return { p: { ...p, every: 'day' }, at } }
  if (at === 'week' && p.said === 'day' && p.on?.length && p.how === 'times') return { p: { ...p, every: 'week', n: p.on.length }, at }
  const to: At = p.said ? (p.said === 'year' ? 'month' : p.said) : at
  if (to === 'day') return { p, at: to }
  if (p.how === 'add' && p.n === 1 && p.unit === 'books' || p.how === 'finish' && /^(?:read|finish)(?: reading)? (?:a|an|one|another)(?: \w+)? book$/i.test(p.tpl)) return { p: { ...p, how: 'finish', n: null, unit: 'pages', thing: 'book', tpl: p.tpl.includes('{n}') ? 'Read a book' : p.tpl, every: p.by && !p.said ? null : to }, at: to }
  // going somewhere or a chore is something you do again, unless it has a date
  if (p.how === 'finish' && !p.by && !p.thing && /^(?:visit|go to|plan an?|sort|organi[sz]e|clean out|submit|make an?)\b/i.test(p.tpl)) return { p: { ...p, how: 'times', n: 1, every: to }, at: to }
  if (p.how === 'finish' || p.how === 'open') return { p: { ...p, every: null }, at: to }
  const once = !p.said && (!!p.by && (p.how === 'add' || (p.n || 1) > 1) || p.unit === 'days' && (p.n || 0) > (to === 'week' ? 7 : 31))
  if (!p.said) p.every = once ? null : to
  void every; return { p, at: to } }
