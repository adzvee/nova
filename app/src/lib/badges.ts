// Badges go by totals, so a missed week never takes anything away. Anything already earned stays earned.
import { add, gap, monday, today } from './dates'
import { amount, anyGoal, brief, countIn, dailies, has, logsOf, mode, prog, shelfOf, type Goal, type Log, type State, lit } from './model'
import { fmt } from './units'
const uuid = () => crypto.randomUUID?.() ?? 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2)
export type Badge = { id: string; name: string; have: number; need: number; set: string; n: number; u: string; why?: string }
const P = ['lotus', 'night', 'gold', 'olive', 'rose', 'sea'], STEPS = [5, 10, 25, 50, 100, 200, 300]
const times = (S: State, g: Goal) => { let n = g.how === 'finish' ? logsOf(S, g.id).filter(l => l.fin).length : logsOf(S, g.id).length; if (g.every === 'day') n = Object.keys(S.days).filter(d => S.days[d][g.id]).length + logsOf(S, g.id).filter(l => !S.days[l.d]?.[g.id]).length; return n }
const shelfDays = (S: State, sh: string) => Object.keys(S.days).filter(d => { const a = dailies(S, d, true).filter(g => shelfOf(g) === sh && g.how === 'times' && g.id !== 'water'); return a.length && a.every(g => S.days[d][g.id] || S.logs.some(l => l.t === g.id && l.d === d)) }).length
export const seen = (S: State): Badge[] => {
  const out: Badge[] = [], put = (id: string, name: string, have: number, need: number, set: string, n: number, u = '') => out.push({ id, name, have: S.got[id] ? need : Math.min(have, need), need, set, n, u })
  S.goals.forEach((g, i) => {
    const st = mode(S, g); if (g.how === 'under' || g.how === 'open' && !g.bd || st === 'stopped' || st === 'paused') return
    const set = P[i % 6], pn = [10, 12, 8, 9, 6, 7][i % 6], ms = logsOf(S, g.id)
    if (g.bd) return g.bd.forEach(([need, how, nm], j) => put(`${g.id}-${need}${how || ''}`, nm || (how ? brief(g) : `${brief(g)} ${need}`), how === 'places' ? new Set(ms.filter(l => l.place).map(l => l.place!.trim().toLowerCase())).size : how === 'months' ? new Set(ms.map(l => l.d.slice(0, 7))).size : g.kind === 'sent' ? countIn(S, g, '0', '9', g) : times(S, g), need, P[(i + j) % 6], [10, 12, 8, 9, 6, 7][(i + j) % 6], how === 'months' ? 'months' : ''))
    if (!g.every) { const p = prog(S, g), f = Math.floor((p.done ? 1 : p.frac) * 100); if (g.how !== 'open') put(`${g.id}-end`, brief(g), f, 100, set, pn, '%'); return }
    if (g.every === 'day') return
    const n = times(S, g), next = STEPS.find(s => s > n && !S.got[`${g.id}-${s}`]) || STEPS.at(-1)!; STEPS.filter(s => S.got[`${g.id}-${s}`] || s <= n || s === next).forEach((s, j) => put(`${g.id}-${s}`, `${brief(g)} ${s}`, n, s, P[(i + j) % 6], [10, 12, 8, 9, 6, 7][(i + j) % 6])) })
  S.goals.forEach((g, i) => { if (!g.aim) return; const so = g.ak === 'hrs' ? logsOf(S, g.id).reduce((s, l) => s + (l.mins || 0) / 60, 0) : g.ak === 'num' || g.how === 'add' ? logsOf(S, g.id).reduce((s, l) => s + (l.n || 0), 0) : times(S, g); put(`${g.id}-aim${g.aim}`, g.aimn || `${brief(g)} ${fmt(g.aim)}`, Math.min(100, Math.floor(so / g.aim * 100)), 100, P[(i + 3) % 6], 11, '%') })
  const D = dailies(S), sh = (s: string) => D.some(g => shelfOf(g) === s && g.how === 'times')
  if (sh('am')) put('am', 'Whole morning shelf', shelfDays(S, 'am'), 14, 'olive', 8, 'days'); if (sh('pm')) put('pm', 'Whole night shelf', shelfDays(S, 'pm'), 14, 'night', 8, 'days')
  const w = S.goals.find(g => g.id === 'water'); if (w) put('h2o', 'Water', Object.keys(S.days).filter(d => prog(S, w, d).done).length, 14, 'sea', 8, 'days')
  if (S.goals.some(g => g.kind === 'sent')) put('app', 'Applications', S.logs.reduce((s, l) => l.k === 'sent' ? s + (l.n || 1) : s, 0), 50, 'gold', 12)
  const gold = S.logs.filter(l => l.t === 'gold').length; ([[1, 'First Gold Star', 5], [5, '5 Gold Stars', 7], [10, '10 Gold Stars', 10]] as const).forEach(([n, t, p]) => put('s' + n, t, gold, n, 'gold', p))
  return out }
// hidden badges: only the ones someone's goals make possible, and nothing about them shows until they're found
export const hidden = (S: State): { id: string; name: string; why: string; ok: boolean; n: number; set: string }[] => {
  const L = S.logs, t = today(), out: [string, string, string, boolean][] = [], put = (ok: unknown, id: string, a: string, b: string, got: boolean) => { if (ok) out.push([id, a, b, got]) }
  const by = (k: string) => L.filter(l => l.k === k || l.t === k).sort((a, b) => a.d < b.d ? -1 : 1), K = (k: string) => S.goals.some(g => g.kind === k), gold = by('gold')
  const ups: Record<string, number> = {}, best: Record<string, number> = {}; L.filter(l => l.w).sort((a, b) => a.d < b.d ? -1 : 1).forEach(l => l.w!.forEach(([n, k]) => { const q = n.trim().toLowerCase(); if (best[q] && k > best[q]) ups[q] = (ups[q] || 0) + 1; best[q] = Math.max(best[q] || 0, k) }))
  S.goals.forEach(g => { const M = logsOf(S, g.id).sort((a, b) => a.d < b.d ? -1 : 1), N = brief(g), X = (k: string) => g.x?.some(x => x[0] === k), fins = M.filter(l => l.fin).length, hrs = M.reduce((s, l) => s + (l.mins ?? 0) / 60, 0)
    if (g.how === 'under') return
    if (g.every) put(1, 'reg-' + g.id, `${N} regular`, 'In 4 different weeks.', new Set(M.map(l => monday(l.d))).size >= 4 && g.every !== 'day' && g.every !== 'month')
    if (g.evm || g.every === 'month') put(1, 'evm-' + g.id, `${N}, three months`, 'In 3 different months.', new Set(M.map(l => l.d.slice(0, 7))).size >= 3)
    if (X('fin')) { put(1, 'f1-' + g.id, 'First one finished', `${N}: one finished.`, fins >= 1); put(1, 'f3-' + g.id, 'Three finished', `${N}: three finished.`, fins >= 3) }
    if (g.kind === 'instrument') { put(1, 'p1-' + g.id, 'First song', 'A full song, finished.', fins >= 1); put(1, 'p3-' + g.id, 'Third song', '3 full songs.', fins >= 3) }
    if (X('real')) { const R = M.filter(l => l.real), m = Math.max(0, ...R.map(l => l.mins || 0)); put(1, 'lr-' + g.id, `${N}, for real`, 'Used with a real person.', R.length > 0); [2, 5, 10].forEach(n => put(1, `l${n}-${g.id}`, `${n} minutes of ${N}`, `A real conversation, ${n} minutes.`, m >= n)) }
    if (g.list?.rot && g.list.items.length > 1) put(1, 'rot-' + g.id, 'Twice around', 'Everything on the list, twice.', g.list.items.every(c => M.filter(l => l.cat === c.n).length >= 2))
    put(M.some(l => l.mins) || g.extras?.includes('mins'), 'h10-' + g.id, `${N}, 10 hours`, '10 hours in total.', hrs >= 10)
    put(g.every === 'week' || g.every === 'month', 'back-' + g.id, `Back to ${N}`, 'You came back after 2 weeks away.', M.some((l, i) => i > 0 && gap(M[i - 1].d, l.d) >= 14)) })
  const places = new Set(L.filter(l => l.place).map(l => l.place!.trim().toLowerCase())), who: Record<string, number> = {}; L.forEach(l => { const q = (l.who || '').trim().toLowerCase(); if (q) who[q] = (who[q] || 0) + 1 })
  put(K('workout'), 'back', 'Back after a miss', 'Training again after 2 weeks away.', by('workout').some((l, i, a) => i > 0 && gap(a[i - 1].d, l.d) >= 14)); put(L.some(l => l.w) || K('workout'), 'ups', 'Weights up', 'Heavier on the same exercise 3 times.', Object.values(ups).some(n => n >= 3))
  put(1, 'ghard', 'Gold Star anyway', 'Earned while your goals were lighter.', gold.some(l => lit(S, 'day', l.d))); put(1, 'op', 'Ten pics in', '10 logs with a pic.', L.filter(l => l.photo).length >= 10); put(1, 'area', 'New ground', '5 different places.', places.size >= 5)
  put(1, 'owh', 'Good company', 'The same person 3 times.', Object.values(who).some(n => n >= 3)); put(1, 'ofv', 'Wrote it down', '10 logs with some writing.', L.filter(l => l.five || (l.note || '').length > 40).length >= 10); put(1, 'vce', 'In your own voice', '5 recordings.', L.filter(l => l.audio).length >= 5)
  put(S.goals.some(g => g.again), 'worn', 'Wore it again', 'The outfit you avoided, a second time.', L.some(l => l.again)); put(S.goals.some(g => g.fresh), 'far', 'Further out', 'Solo, somewhere completely new.', L.some(l => l.new)); put(K('plan'), 'init', 'Initiator', 'Made the plan 5 times.', by('plan').length >= 5); put(K('social'), 'host', 'Your event', 'You organised it.', by('social').some(l => l.host))
  put(S.goals.some(g => g.x?.some(x => x[0] === 'mind')), 'mind', 'Changed my mind', 'A topic that moved your opinion.', L.some(l => l.mind)); put(K('album'), 'gen', 'Album explorer', '5 different genres.', new Set(by('album').map(l => (l.genre || '').trim().toLowerCase()).filter(Boolean)).size >= 5); put(K('voice'), 'clr', 'Voice, clearer', '20 voice notes and one pinned as your best.', by('voice').length >= 20 && by('voice').some(l => l.pin))
  put(K('hobby'), 'hd', 'Keep or drop', 'Three tries, then a decision.', S.hob.some(h => h.keep != null)); put(K('hobby'), 'h2', 'Two kept', 'Two new hobbies that stuck.', S.hob.filter(h => h.keep === true).length >= 2); put(K('study'), 'early', 'Started early', '10 assignments started.', by('study').length >= 10); put(K('sent'), 'a75', 'Serious volume', '75 applications sent.', L.reduce((s, l) => l.k === 'sent' ? s + (l.n || 1) : s, 0) >= 75); put(K('skills'), 'ship', 'Shipped', 'A finished project.', by('skills').some(l => l.fin))
  put(S.goals.some(g => g.how === 'under'), 'zero', 'Kept to it', '30 clean days on one thing.', S.goals.some(g => g.how === 'under' && !g.n && (g.every === 'day' ? Object.keys(S.days).filter(d => S.days[d][g.id]).length >= 30 : !!g.start && !logsOf(S, g.id).some(l => gap(l.d, t) < 30) && gap(g.start, t) >= 30)))
  const gm: Record<string, number> = {}; gold.forEach(l => { const m = l.d.slice(0, 7); gm[m] = (gm[m] || 0) + 1 })
  put(1, 'gt', 'Every kind of star', 'Gold Stars in 4 different tags.', new Set(gold.map(l => l.tag).filter(Boolean)).size >= 4); put(1, 'g3', 'Gold month', '3 Gold Stars in one month.', Object.values(gm).some(n => n >= 3)); put(1, 'gp', 'Picture proof', 'A Gold Star with a photo.', gold.some(l => l.photo))
  return out.map(([id, name, why, ok], i) => ({ id, name, why, ok, n: 5 + i % 7, set: ['rose', 'sea', 'gold', 'night', 'olive', 'lotus'][i % 6] })) }
export type Won = { pre: string; name: string; sub: string; n: number; set: string; label?: string | number; bloom?: 1 }
// after any change: mark what's newly finished, take back what no longer is, and hand out badges
export const settle = (S: State): Won[] => { const now = Date.now(), t = today(), out: Won[] = []
  S.goals.forEach(g => { const id = 'end-' + g.id, had = S.logs.find(l => l.id === id), ok = !g.st && !g.every && mode(S, g) === 'done' && g.how !== 'under'; if (ok && !had) { const last = logsOf(S, g.id).sort((a, b) => a.d < b.d ? 1 : -1)[0]; S.logs.push({ id, t: 'mile', k: 'mile', mid: g.id, auto: 1, d: last?.d || t, title: brief(g), gn: brief(g), pin: 1, u: now, c: now }); const weight = g.how === 'level' && /kg|lb|stone/.test(g.unit); out.push({ pre: 'Finished', name: brief(g), sub: weight ? 'It’s saved on your timeline.' : 'All of it, done.', n: 10, set: 'gold' }) } else if (!ok && had && !g.st) S.logs = S.logs.filter(l => l !== had) })
  const add1 = (b: { id: string; name: string; n: number; set: string; why?: string }, vis: number, need?: number) => { S.got[b.id] = t; S.logs.push({ id: uuid(), t: 'badge', k: 'badge', d: t, title: b.name, note: b.why || '', b: b.set, pn: b.n, bid: b.id, vis, ...(vis ? { lb: need } : {}), u: now, c: now }); out.push({ pre: vis ? 'Unlocked' : 'Hidden badge', name: b.name, sub: b.why || 'On your timeline.', n: b.n, set: b.set, label: vis ? need : '' }) }
  seen(S).forEach(b => { if (!S.got[b.id] && b.have >= b.need) { if (b.id.endsWith('-end')) S.got[b.id] = t; else add1(b, 1, b.need) } }); hidden(S).forEach(b => { if (!S.got[b.id] && b.ok) add1(b, 0) })
  Object.keys(S.got).forEach(k => { if (k.endsWith('-end')) { const g = anyGoal(S, k.slice(0, -4)); if (g && !g.st && !g.every && mode(S, g) !== 'done') delete S.got[k] } })
  const w = monday(t), W = S.goals.filter(g => g.every === 'week' && !g.soft && g.how !== 'under' && g.how !== 'open' && mode(S, g) === 'on' && prog(S, g).need); if (!S.done[w] && W.length > 1 && W.every(g => prog(S, g).done)) { S.done[w] = 1; out.push({ pre: 'In full bloom', name: 'Week complete', sub: 'Every weekly flower is open.', n: 0, set: '', bloom: 1 }) }
  return out }
export { add, amount, has, uuid }
export type { Log }
