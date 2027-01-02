// What a goal is, and how far along it is. Nothing here is ever stored as "done": it's always worked out from what was logged,
// so fixing or deleting a log fixes everything that depended on it.
import { add, DAYS, gap, monday, period, range, short, today, wd, mname, type Every } from './dates'
import { convert, fmt, isMoney, kin, unitName, unitOf, withU } from './units'
import type { How } from './parse'
export type Spec = { how: How; n: number | null; unit: string; every: Every; on?: number[]; size?: { n: number; unit: string } }
export type Goal = Spec & {
  id: string; tpl: string; label?: string; start: string; by?: string; from?: number; thing?: string; total?: boolean
  was?: (Spec & { to: string })[] // targets it used to have, and the day each one stopped counting
  st?: 'paused' | 'done' | 'stopped'; stAt?: string; off?: [string, string][]; gone?: string; at?: 'week' | 'month' | 'none' // for something with no week or month of its own: the page it was added from
  sh?: 'am' | 'day' | 'pm'; ic?: string; pic?: string; sec?: string; soft?: 1; min?: number
  extras?: string[]; // what was filled in last time, so it's ready next time
  kind?: string; q?: string; qs?: Record<string, string>; x?: [string, string][]; list?: { q?: string; items: { n: string; x: string[]; done?: 1 }[]; rot?: 1; ago?: 1; grow?: 1; fin?: 1 }
  ask?: string; aim?: number; aimn?: string; ak?: string; bd?: [number, string, string][]; art?: string; out?: 1; pre?: string; won?: string; again?: 1; fresh?: 1; evm?: 1
}
export type Log = { id: string; t: string; k?: string; gn?: string; d: string; title: string; note?: string; n?: number; un?: string; mins?: number; pg?: number; of?: number; q?: 1; also?: string[]; a?: Record<string, number>; fin?: 1; u: number; c: number; photo?: string; before?: string; audio?: string; place?: string; who?: string; five?: string; rate?: string; link?: string; next?: string; w?: [string, number][]; up?: number; cat?: string; tk?: string[]; pin?: number; bid?: string; vis?: number; lb?: number | string; b?: string; pn?: number; mid?: string; auto?: 1;[k: string]: any }
// goals made lighter between two dates: a and b are both included, and n holds the smaller number picked for each goal
export type Light = { id: string; a: string; b: string; why?: string; n: Record<string, number>; off?: string }
export type State = { v: 4; look: string; lb: 0 | 1; start: string; goals: Goal[]; past: Goal[]; secs: string[]; logs: Log[]; days: Record<string, any>; minw: Record<string, any>; light: Light[]; hob: { n: string; k: number; keep: boolean | null }[]; off: string[]; got: Record<string, string>; done: Record<string, any>; base: any; pre?: any; snaps: Record<string, any>; dead: Record<string, number>; cu: number; owner: string; drafts: any[]; rem?: import('./remind').Rem }
export const fresh = (): State => ({ v: 4, look: 'lotus', lb: 0, start: today(), goals: [], past: [], secs: [], logs: [], days: {}, minw: {}, light: [], hob: [], off: [], got: {}, done: {}, base: null, snaps: {}, dead: {}, cu: 0, owner: '', drafts: [] })

/* ---------- words ---------- */
const cap = (t: string) => t ? t[0].toUpperCase() + t.slice(1) : t
export const title = (g: Goal) => { const v = g.how === 'add' && g.n == null ? g.unit : withU(g.n ?? 0, g.unit), t = g.tpl.includes('{gap}') ? g.tpl.replace('{gap}', withU(+Math.abs((g.n ?? 0) - (g.from ?? 0)).toFixed(2), g.unit)) : g.tpl.includes('{n}') ? g.tpl.replace('{n}', g.how === 'under' ? 'at most ' + v : v) : g.tpl; return cap(t.trim().replace(/\s+/g, ' ')) || 'Goal' }
// a few words for under a flower or a shelf object: the number is shown next to it already
export const brief = (g: Goal) => { if (g.label) return g.label; if (g.tpl.includes('{gap}')) return title(g); let t = g.tpl
  if (t.includes('{n}')) { const u = unitOf(g.unit), plain = u?.fam || isMoney(g.unit) || !g.unit; if (g.how === 'level') t = title(g); else if (/\{n\} of /.test(t)) t = t.replace('{n} of ', ''); else if (plain || g.unit === 'pages') t = t.replace(/(?: for| at most)? ?\{n\}/i, ''); else t = t.replace('{n}', unitName(g.unit, 2)).replace(/^(?:do|have|take|make|complete|walk|put|drink|at most) /i, '') }
  t = t.trim().replace(/\s+/g, ' ').replace(/^(?:go to the|go to|go for a|do my|do the|take my) (?=\D)/i, '').replace(/^(?:a|an|the) /i, '').replace(/ (?:of|to)$/i, ''); return !t || isMoney(g.unit) && !/ /.test(t) ? title(g) : cap(t) }
const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
const per = { day: 'a day', week: 'a week', month: 'a month', year: 'a year' }
export const daysWords = (on: number[]) => on.length === 7 ? 'every day' : on.join() === '0,1,2,3,4' ? 'on weekdays' : on.join() === '5,6' ? 'on weekends' : 'on ' + list(on.map(d => on.length > 3 ? DAYS[d].slice(0, 3) : DAYS[d] + 's'))
export const often = (g: Spec): string => {
  const e = g.every
  if (g.how === 'open') return 'whenever it happens'
  if (!e) return g.how === 'times' && g.n && g.n > 1 && g.unit !== 'days' ? `${g.n} times in total` : g.how === 'finish' || g.how === 'level' ? 'just once' : 'in total'
  if (g.how === 'times') { const u = g.unit === 'days' ? `${g.n} days ` : ''; if (e === 'day') return g.n && g.n > 1 ? `${g.n} times a day` : g.on ? daysWords(g.on) : 'every day'; if (g.on?.length && g.on.length === g.n) return 'every week, ' + daysWords(g.on); return u ? u + per[e] : `${g.n === 1 ? 'once' : g.n === 2 ? 'twice' : g.n + ' times'} ${per[e]}${g.on ? ', ' + daysWords(g.on) : ''}` }
  return e === 'day' && g.on ? daysWords(g.on) : 'every ' + e }
export const sched = (g: Goal) => { if (g.soft) return 'whenever it happens'; const amt = g.how === 'add' && !g.tpl.includes('{n}') && g.n != null ? withU(g.n, g.unit) + ' ' : g.how === 'under' && g.n && !g.tpl.includes('{n}') ? `${withU(g.n, g.unit)} at most ` : ''; const o = often(g); return [amt ? amt + (g.every ? per[g.every] : o) : o, g.by ? `until ${short(g.by)}` : ''].filter(Boolean).join(', ').replace(/^(?:just once|in total), until|in total, until/, 'by') }

/* ---------- the state it's in ---------- */
export const specAt = (g: Goal, d: string): Spec => g.was?.find(w => d < w.to) || g
export const isDaily = (g: Goal) => g.every === 'day'
export const byId = (S: State, id: string) => S.goals.find(g => g.id === id)
export const anyGoal = (S: State, id: string) => byId(S, id) || S.past.find(g => g.id === id)
export const has = (l: Log, id: string) => l.t === id || !!l.also?.includes(id)
export const logsOf = (S: State, id: string) => S.logs.filter(l => has(l, id))
export const liveOn = (g: Goal, d: string) => (!g.start || d >= g.start) && !(g.gone && d >= g.gone) && !((g.st === 'stopped' || g.st === 'done') && g.stAt && d >= g.stAt) && !(g.st === 'paused' && g.stAt && d >= g.stAt) && !(g.every && g.by && d > g.by) && !g.off?.some(([a, b]) => d >= a && d < b)
export const dueOn = (g: Goal, d: string) => liveOn(g, d) && !(specAt(g, d).every === 'day' && specAt(g, d).on && !specAt(g, d).on!.includes(wd(d)))
export type Mode = 'on' | 'soon' | 'paused' | 'done' | 'stopped' | 'late' | 'ended'
export const mode = (S: State, g: Goal, t = today()): Mode => {
  if (g.st) return g.st
  if (g.how !== 'under' && g.how !== 'open' && !g.every && reached(S, g, t)) return 'done'
  if (g.by && t > g.by) return g.every ? 'ended' : g.how === 'under' ? (used(S, g, t) > (g.n || 0) ? 'late' : 'done') : 'late'
  return g.start && g.start > t ? 'soon' : 'on' }

/* ---------- counting ---------- */
// how much one log adds to a goal, in that goal's own unit. null when it was logged without a number
export const amount = (g: Goal, l: Log, unit = g.unit): number | null => {
  if (l.a?.[g.id] != null) return l.a[g.id]
  if (g.thing === 'book' && unit === 'books') return l.n != null && l.un === 'books' ? l.n : l.t === g.id || l.fin ? 1 : 0
  const fam = unitOf(unit)?.fam
  if (fam === 'time' && l.mins != null) return convert(l.mins, 'min', unit)
  if (l.n == null) return null
  if (l.un === unit || !l.un && l.t === g.id) return l.n
  if (fam && unitOf(l.un || '')?.fam === fam) return convert(l.n, l.un!, unit)
  return l.t === g.id ? l.n : null }
const byNewest = (a: Log, b: Log) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.c || 0) - (a.c || 0)
export const newest = byNewest
const sumDay = (g: Goal, ls: Log[], unit: string) => { if (g.total) { const l = [...ls].sort(byNewest)[0]; return l ? amount(g, l, unit) || 0 : 0 } return ls.reduce((s, l) => s + (amount(g, l, unit) || 0), 0) }
const groupDays = (ls: Log[]) => { const m = new Map<string, Log[]>(); ls.forEach(l => m.set(l.d, [...(m.get(l.d) || []), l])); return m }
// how many times something was done: a log that came in under the size ("3 of 5 km") only counts once the day adds up to it
const timesIn = (g: Goal, sp: Spec, ls: Log[]) => { const days = groupDays(ls); if (sp.unit === 'days') return days.size; let n = 0; days.forEach(a => { if (!sp.size) { n += a.length; return } let part = 0; a.forEach(l => { const v = amount(g, l, sp.size!.unit); if (v == null || v >= sp.size!.n - 1e-9) n++; else part += v }); n += Math.floor(part / sp.size.n + 1e-9) }); return n }
export const countIn = (S: State, g: Goal, a: string, b: string, sp: Spec = specAt(g, a)): number => {
  if (g.id === 'water') { let s = 0; for (const d in S.days) if (d >= a && d <= b) s += S.days[d].ml || 0; return convert(s, 'ml', sp.unit) }
  const ls = S.logs.filter(l => has(l, g.id) && l.d >= a && l.d <= b)
  if (sp.how === 'times' || sp.how === 'open' || sp.how === 'finish') { let n = timesIn(g, sp, ls); if (sp.every === 'day') for (const d in S.days) if (d >= a && d <= b && S.days[d][g.id]) n += +S.days[d][g.id]; return n }
  if (sp.how === 'under' && !sp.n) return ls.reduce((s, l) => s + (l.n || 1), 0)
  let n = 0; groupDays(ls).forEach(x => n += sumDay(g, x, sp.unit)); return n }
export const used = (S: State, g: Goal, t = today()) => { const sp = specAt(g, t), [a, b] = period(sp.every, t); return countIn(S, g, a, b, sp) }
/* numbers that go up and down */
export const readings = (S: State, g: Goal) => logsOf(S, g.id).filter(l => amount(g, l) != null).sort(byNewest)
export const level = (S: State, g: Goal, t = today()) => {
  const r = readings(S, g).filter(l => l.d <= t), now = r.length ? amount(g, r[0])! : g.from ?? null, from = g.from ?? (r.length ? amount(g, r.at(-1)!)! : null), down = from != null && g.n != null && g.n < from
  // weight moves about from day to day, so progress goes by the best of the last ten days
  let best = now; if (now != null && unitOf(g.unit)?.fam === 'mass') r.filter(l => gap(l.d, t) <= 10).forEach(l => { const v = amount(g, l)!; if (down ? v < best! : v > best!) best = v })
  return { now, from, down, best, at: r[0]?.d || '' } }
// for something finished once, like a book: the page they've reached, out of how many
export const along = (S: State, g: Goal) => { const all = logsOf(S, g.id).sort(byNewest), k = g.every ? all.findIndex(l => l.fin) : -1, ls = k < 0 ? all : all.slice(0, k); const of = g.size?.n || ls.find(l => l.of)?.of || 0; const pg = Math.max(0, ...ls.map(l => l.pg || 0)), sum = ls.reduce((s, l) => s + (l.un === 'pages' ? l.n || 0 : 0), 0); return { at: pg || sum, of } }
// the lighter stretch that touches this day, week or month. Turning it off puts the current ones back to normal straight away
export const lit = (S: State, every: NonNullable<Every>, d = today()) => { const [x, y] = period(every, d); return S.light.find(l => l.a <= y && l.b >= x && !(l.off && l.off >= x && l.off <= y)) }
// what can be made lighter: anything with a number that starts again
export const canLight = (S: State) => active(S).filter(g => ['day', 'week', 'month'].includes(g.every || '') && (g.how === 'times' || g.how === 'add') && !g.soft)
// busy weeks from before become lighter stretches
export const oldLight = (S: State): State => { const ks = Object.keys(S.minw || {}); if (!ks.length) return S.light ? S : { ...S, light: [] }; return { ...S, minw: {}, light: [...(S.light || []), ...ks.filter(k => !S.light?.some(l => l.id === k)).map(k => ({ id: k, a: k, b: add(k, 6), ...(typeof S.minw[k] === 'string' ? { why: S.minw[k] } : {}), n: Object.fromEntries(S.goals.filter(g => g.every === 'week' && g.how !== 'under' && !g.soft).map(g => [g.id, g.min ?? Math.ceil((g.n ?? 1) / 2)])) }))] } }
export const need = (S: State, g: Goal, d = today(), sp: Spec = specAt(g, d)) => { const n = sp.n ?? 1; const k = sp.every && sp.how !== 'under' && lit(S, sp.every, d)?.n[g.id]; return typeof k === 'number' ? Math.min(n, k) : n }
export type Prog = { have: number; need: number; left: number; frac: number; done: boolean; of: string; rest: string; part: boolean; a: string; b: string }
export const prog = (S: State, g: Goal, d = today()): Prog => {
  const sp = specAt(g, d), [a0, b] = period(sp.every, d), a = g.start && a0 < g.start && b >= g.start && sp.every ? a0 : a0, part = !!sp.every && !!g.start && g.start > a0 && g.start <= b
  const R = (have: number, nd: number, frac: number, done: boolean, of: string, rest: string): Prog => ({ have, need: nd, left: Math.max(0, +(nd - have).toFixed(6)), frac: Math.max(0, Math.min(1, frac || 0)), done, of, rest, part, a, b })
  const u = sp.unit, when = sp.every === 'day' ? (d === today() ? 'today' : 'that day') : sp.every ? `this ${sp.every}` : ''
  if (sp.how === 'level') { const L = level(S, g, d), n = g.n!; if (L.now == null || L.from == null) return R(0, n, 0, false, `to ${withU(n, u)}`, 'log where you are now'); const ok = L.down ? L.best! <= n + 1e-9 : L.best! >= n - 1e-9, tot = Math.abs(L.from - n), gone = L.down ? L.from - L.best! : L.best! - L.from; return R(L.now, n, ok ? 1 : tot ? Math.max(0, gone / tot) : 1, ok, `now ${withU(L.now, u)}`, ok ? 'you’re there' : `${withU(+Math.abs(L.best! - n).toFixed(2), u)} to go`) }
  if (sp.how === 'finish') { const mine = logsOf(S, g.id), fin = mine.some(l => l.fin && l.d <= (sp.every ? b : d) && l.d >= a), p = along(S, g), some = sp.every ? mine.filter(l => l.d >= a && l.d <= b).length : mine.length; return R(fin ? 1 : 0, 1, fin ? 1 : p.of ? Math.min(.97, p.at / p.of) : Math.min(.45, some * .15), fin, fin ? 'finished' : p.of && p.at ? `page ${fmt(p.at)} of ${fmt(p.of)}` : p.at ? `page ${fmt(p.at)}` : some ? 'started' : 'not started', fin ? (sp.every ? `done ${when}` : 'finished') : p.of && p.at ? `${withU(Math.max(0, p.of - p.at), 'pages')} to go` : '') }
  const have = countIn(S, g, a, b, sp)
  if (sp.how === 'open') return R(have, 0, have ? 1 : 0, false, logsOf(S, g.id).length ? `${fmt(countIn(S, g, '0', '9', sp))} so far` : 'nothing yet', '')
  if (sp.how === 'under') { const n = sp.n || 0, left = n - have; return R(have, n, n ? Math.max(0, left / n) : have ? 0 : 1, have <= n, n ? (left >= 0 ? `${withU(+left.toFixed(2), u)} left` : `${withU(+(-left).toFixed(2), u)} over`) : have ? `${fmt(have)} ${sp.every ? when : 'so far'}` : sp.every === 'day' && S.days[d]?.[g.id] ? `kept to it ${when}` : 'none ' + (sp.every ? when : 'so far'), '') }
  const nd = need(S, g, d, sp), done = have >= nd - 1e-9, left = Math.max(0, nd - have), word = sp.how === 'times' ? '' : u
  const of = !nd ? 'resting' : sp.how === 'times' ? `${fmt(have)} of ${fmt(nd)}` : isMoney(u) ? `${withU(have, u)} of ${withU(nd, u)}` : `${fmt(have)} of ${withU(nd, u)}`
  if (sp.how === 'times' && sp.every === 'day' && nd === 1) return R(have, 1, have, done, done ? 'done' : d === today() ? 'not yet today' : 'not done', done ? `done for ${when}` : '')
  return R(have, nd, nd ? have / nd : 1, done, of, !nd ? `resting ${when}` : done ? (sp.every ? `done ${sp.every === 'day' ? 'for ' + when : when}` : 'finished') : `${withU(+left.toFixed(2), word)}${sp.how === 'times' ? (sp.unit === 'days' ? (left === 1 ? ' day' : ' days') : '') : ''} to go${sp.every && sp.every !== 'day' ? ' ' + when : ''}`) }
export const reached = (S: State, g: Goal, t = today()) => !g.every && prog(S, g, t).done

/* ---------- how Nova will treat a goal, said plainly before it's added ---------- */
export const explain = (g: Goal): string => {
  const u = g.unit, n = g.n ?? 1, T = withU(n, u), again = g.every === 'day' ? 'starts again every morning' : g.every === 'week' ? 'starts again every Monday' : g.every === 'month' ? 'starts again on the 1st' : 'starts again every January', by = g.by ? ` by ${short(g.by)}` : ''
  switch (g.how) {
    case 'times': return !g.size && g.unit !== 'days' ? '' : g.size ? `A time counts once you’ve reached ${withU(g.size.n, g.size.unit)}.` : `Each day you log counts once.`
    case 'add': return g.total ? `Put in your total for the day whenever you like. Nova adds up the days${g.every === 'day' ? '' : g.every ? `, and the ${g.every} is done at ${T}` : `, and it’s finished at ${T}`}.${g.every ? ` It ${again}.` : ''}` : `Nova adds up what you log. ${g.every ? `${g.every === 'day' ? 'Today' : `The ${g.every}`} is done at ${T}, and it ${again}.` : `It’s finished at ${T}${by}.`}`
    case 'level': return `Log the number whenever you check it. Only where you are now counts, and it’s finished at ${g.n == null ? 'your number' : T}${by}.`
    case 'finish': return g.every ? `Log it as many times as you like while you work on it. The ${g.every} is done when you say you’ve finished, and it ${again}.` : `Log it as many times as you like while you work on it. It’s only finished when you say it is${g.by ? `, and it’s due${by}` : ''}.`
    case 'under': return !n ? (g.every === 'day' ? 'If you don’t say how a day went, Nova asks the next time you open it.' : `Log it if it happens. Nova keeps count${by ? ' until ' + short(g.by!) : ''}.`) : `Log it each time and Nova shows how much of ${T} is left. It ${g.every ? again : 'runs' + (g.by ? ' until ' + short(g.by) : '')}.`
    default: return 'There’s nothing to hit. Log it whenever it happens and it all stays in one place.' } }

/* ---------- pages ---------- */
export const shelfOf = (g: Goal): 'am' | 'day' | 'pm' => g.sh || 'day'
export const dailies = (S: State, d = today(), all = false) => [...S.goals, ...(all ? S.past : [])].filter(g => specAt(g, d).every === 'day' && dueOn(g, d) && (all || mode(S, g, d) === 'on') && !(g.how !== 'under' && lit(S, 'day', d)?.n[g.id] === 0))
// "no phone in bed" is done for the day once it's ticked. A daily limit, like 2 coffees, has nothing to finish
export const avoid = (g: Goal) => g.how === 'under' && !g.n
export const doneOn = (S: State, g: Goal, d = today()) => avoid(g) ? !!S.days[d]?.[g.id] && !S.logs.some(l => l.t === g.id && l.d === d) : g.how === 'under' ? true : prog(S, g, d).done
export const dayFrac = (S: State, d: string): [number, number] => { const a = dailies(S, d, true).filter(g => g.how !== 'under' || avoid(g)); return [a.filter(g => doneOn(S, g, d)).length, a.length] }
export const active = (S: State, t = today()) => S.goals.filter(g => mode(S, g, t) === 'on')
// which page a goal lives on: 0 today, 1 week, 2 month. Something finished once stays on the page it was added from
// Something with no number to reach lives on anytime (3). Limits aren't goals, so they have their own place under More (-1)
export const pageOf = (g: Goal): 0 | 1 | 2 | 3 | -1 => g.every === 'day' ? 0 : g.how === 'under' ? -1 : g.soft || g.how === 'open' || g.at === 'none' ? 3 : g.every === 'week' ? 1 : g.every ? 2 : g.at === 'week' ? 1 : 2
export const onPage = (S: State, n: 1 | 2 | 3 | -1, t = today()) => active(S, t).filter(g => pageOf(g) === n)
// what could move forward today, most pressing first
export const forToday = (S: State, t = today()): Goal[] => active(S, t).filter(g => !isDaily(g) && g.how !== 'under' && g.how !== 'open' && !g.soft).map(g => { const p = prog(S, g, t); if (p.done || g.every && !p.need) return null; const didToday = S.logs.some(l => has(l, g.id) && l.d === t)
  if (g.on?.length) return g.on.includes(wd(t)) ? (didToday ? null : { g, s: 10 }) : null
  if (didToday) return null
  const end = g.every ? p.b : g.by; if (!end) return { g, s: .2 }; const days = gap(t, end) + 1, rest = g.how === 'times' ? p.left / days : (1 - p.frac) * (g.every === 'week' ? 7 : 30) / days / 2; return { g, s: rest } }).filter(Boolean).sort((a, b) => b!.s - a!.s).map(x => x!.g)
// earlier weeks or months, each measured against the target it had then
export const history = (S: State, g: Goal, k = 8, t = today()) => { const st = g.start || [S.start, ...logsOf(S, g.id).map(l => l.d)].sort()[0], out: (Prog & { label: string; now: boolean })[] = []; let d = t; for (let i = 0; i < k; i++) { const e = specAt(g, d).every; if (!e) break; const [a, b] = period(e, d); if (b < st) break; out.unshift({ ...prog(S, g, d > b ? b : d), label: e === 'day' ? 'MTWTFSS'[wd(a)] : e === 'week' ? short(a) : e === 'month' ? mname(a).slice(0, 3) : a.slice(0, 4), now: i === 0 }); d = add(a, -1) } return out }
export const totals = (S: State, g: Goal): string[] => { const ls = logsOf(S, g.id), out: string[] = []; let n = ls.length; if (g.every === 'day' && g.id !== 'water') for (const d in S.days) if (S.days[d][g.id]) n += +S.days[d][g.id]
  const mins = ls.reduce((s, l) => s + (l.mins || 0), 0); if (g.how === 'add' || g.id === 'water') { const s = countIn(S, g, '0', '9', g); if (s) out.push(withU(s, g.unit)) } else if (n && g.how !== 'level') out.push(g.how === 'under' ? `${withU(countIn(S, g, '0', '9', g), g.unit)}` : n === 1 ? 'once' : `${n} times`)
  if (mins >= 60 && unitOf(g.unit)?.fam !== 'time') out.push(withU(+(mins / 60).toFixed(1), 'hours')); return out }
export const keptDays = (S: State, g: Goal) => Object.keys(S.days).filter(d => S.days[d][g.id] && !S.logs.some(l => l.t === g.id && l.d === d)).length
// "no spending": days nobody has said anything about yet. Only the last three, so a break never comes back as a list of chores
export const unasked = (S: State, t = today()) => S.goals.filter(g => g.how === 'under' && !g.n && g.every === 'day' && mode(S, g, t) === 'on').flatMap(g => [1, 2, 3].map(i => add(t, -i)).filter(d => dueOn(g, d) && d >= g.start && !S.days[d]?.[g.id] && !S.logs.some(l => has(l, g.id) && l.d === d)).map(d => ({ g, d }))).sort((a, b) => a.d < b.d ? 1 : -1)
export const lastSeen = (S: State, t = today()) => { let m = ''; S.logs.forEach(l => { if (l.d > m && l.d <= t) m = l.d }); Object.keys(S.days).forEach(d => { if (d > m && d <= t && Object.entries(S.days[d]).some(([k, v]) => k !== 'u' && v)) m = d }); return m }
export const weekName = (w: string) => range(w)
export { kin }
// a change to the target counts from now on. Weeks that already ended keep the target they had
export const retarget = (g: Goal, next: Partial<Goal>, t = today()): Goal => { const keys = ['how', 'n', 'unit', 'every', 'on', 'size'] as const, same = keys.every(k => JSON.stringify(g[k]) === JSON.stringify(k in next ? next[k] : g[k])); const out: Goal = { ...g, ...next }; if (same || !g.every || g.start >= t) return out; const [a] = period(g.every, t), to = out.every ? period(out.every, t)[0] : a, old: any = { to }; keys.forEach(k => { if (g[k] !== undefined) old[k] = g[k] }); if (to > g.start || !g.start) out.was = [...(g.was || []).filter(w => w.to < to), ...(g.was?.some(w => w.to === to) ? [g.was.find(w => w.to === to)!] : [old])]; return out }
