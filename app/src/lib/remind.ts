// What to remind someone of, and when. The phone works this out itself for the next two weeks.
import { add, dt, monthEnd, today, wd } from './dates'
import { active, avoid, brief, byId, dailies, doneOn, isDaily, logsOf, mode, pageOf, prog, shelfOf, type Goal, type State } from './model'
import { withU } from './units'
export type Kind = 'am' | 'water' | 'pm' | 'left' | 'week' | 'month'
export type Own = { id: string; g: string; at: string; days?: number[] }
export type Rem = { off?: Partial<Record<Kind, 1>>; t?: Partial<Record<Kind, string>>; own?: Own[] }
export type Note = { at: number; t: string; b: string; go: string }
export const TIMES: Record<Kind, string> = { am: '08:00', water: '11:00 15:00 19:00', pm: '21:00', left: '22:00', week: '10:00', month: '17:00' }
export const KINDS: Kind[] = ['am', 'water', 'pm', 'left', 'week', 'month']
export const timeOf = (S: State, k: Kind) => S.rem?.t?.[k] || TIMES[k]
const isOn = (S: State, k: Kind) => !S.rem?.off?.[k]
const when = (d: string, t: string) => { const x = dt(d), [h, m] = t.split(':').map(Number); x.setHours(h, m, 0, 0); return +x }, mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3)
const list = (a: string[]) => { const u = [...new Set(a)]; return u.length < 2 ? u[0] || '' : u.length < 5 ? `${u.slice(0, -1).join(', ')} and ${u.at(-1)}` : `${u.slice(0, 3).join(', ')} and ${u.length - 3} more` }
const day = (S: State, d: string) => dailies(S, d).filter(g => !(g.how === 'under' && !avoid(g)))
const goals = (S: State, d: string, p: 1 | 2) => active(S, d).filter(g => pageOf(g) === p && g.every !== 'year')
// which ones make sense for the goals someone has
export const fits = (S: State, k: Kind) => { const t = today(), D = S.goals.filter(g => isDaily(g) && mode(S, g, t) !== 'ended' && (g.how !== 'under' || avoid(g))); return k === 'water' ? D.some(g => g.id === 'water') : k === 'am' || k === 'pm' ? D.some(g => g.id !== 'water' && !avoid(g) && shelfOf(g) === k) : k === 'left' ? !!D.length : active(S, t).some(g => pageOf(g) === (k === 'week' ? 1 : 2)) }
const togo = (S: State, g: Goal, d: string, now: boolean) => { const p = prog(S, g, d); return now && p.have && (g.how === 'times' || g.how === 'add') ? `${brief(g)} (${g.how === 'times' ? p.left : withU(p.left, g.unit)} to go)` : brief(g) }
export const plan = (S: State, now = Date.now(), days = 14): Note[] => { const t = today(), out: Note[] = [], put = (d: string, at: string, n: Omit<Note, 'at'>) => { const x = when(d, at); if (x > now + 20000 && n.b) out.push({ at: x, ...n }) }
  for (let i = 0; i < days; i++) { const d = add(t, i), D = day(S, d), not = D.filter(g => !doneOn(S, g, d)), on = (sh: string) => not.filter(g => g.id !== 'water' && !avoid(g) && shelfOf(g) === sh), am = on('am'), pm = on('pm'), w = not.find(g => g.id === 'water')
    if (isOn(S, 'am') && am.length) put(d, timeOf(S, 'am'), { t: 'Morning', b: list(am.map(brief)), go: 'today' })
    if (isOn(S, 'pm') && pm.length) put(d, timeOf(S, 'pm'), { t: 'Night', b: list(pm.map(brief)), go: 'today' })
    if (isOn(S, 'water') && w) { const p = prog(S, w, d); timeOf(S, 'water').split(' ').forEach(x => put(d, x, { t: 'Water', b: i ? `${withU(p.need, w.unit)} today` : `${withU(+p.left.toFixed(2), w.unit)} to go today`, go: 'today' })) }
    // nothing new to say if the night one covered the same things a moment ago
    const same = isOn(S, 'pm') && pm.length && not.every(g => pm.includes(g)) && Math.abs(mins(timeOf(S, 'left')) - mins(timeOf(S, 'pm'))) <= 60
    if (isOn(S, 'left') && not.length && !same) put(d, timeOf(S, 'left'), { t: 'Left today', b: list(not.map(brief)), go: 'today' })
    if (isOn(S, 'week') && wd(d) === 5) { const a = goals(S, d, 1).filter(g => !prog(S, g, d).done); put(d, timeOf(S, 'week'), { t: 'Left this week', b: list(a.map(g => togo(S, g, d, add(t, 6 - wd(t)) >= d))), go: 'week' }) }
    if (isOn(S, 'month') && d === add(monthEnd(d), -3)) { const a = goals(S, d, 2).filter(g => !prog(S, g, d).done); put(d, timeOf(S, 'month'), { t: 'Left this month', b: list(a.map(g => togo(S, g, d, d.slice(0, 7) === t.slice(0, 7)))), go: 'month' }) }
    for (const o of S.rem?.own || []) { const g = byId(S, o.g); if (!g || mode(S, g, d) !== 'on' || o.days?.length && !o.days.includes(wd(d))) continue; const daily = isDaily(g), p = pageOf(g), q = prog(S, g, d); if (daily ? !D.includes(g) && !(g.how === 'under' && !avoid(g)) || doneOn(S, g, d) : p === 3 || g.how === 'under' ? logsOf(S, g.id).some(l => l.d === d) : q.done) continue
      put(d, o.at, { t: brief(g), b: daily ? 'Not ticked yet today' : p === 3 || g.how === 'under' ? 'Tap to log it' : q.a <= t && t <= q.b ? q.of : `Your ${p === 1 ? 'weekly' : 'monthly'} goal`, go: daily ? 'today' : 'goal:' + g.id }) } }
  return out.sort((a, b) => a.at - b.at).slice(0, 150) }
