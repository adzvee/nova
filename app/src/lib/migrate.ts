// Brings a Nova from the first version (v3) into this one. It works on a copy, and nothing that was logged is dropped.
import { today } from './dates'
import { fresh, type Goal, type Log, type State, oldLight } from './model'
const minsOf = (l: any) => l.mins ?? (['sent', 'num'].includes(l.k) ? undefined : l.nu ? undefined : l.n || undefined)
const goal3 = (g: any, old: any): Goal => {
  const o: Goal = { id: g.id, tpl: g.name, label: g.short || undefined, how: 'times', n: g.n || 1, unit: '', every: g.per === 'w' ? 'week' : g.per === 'm' ? 'month' : null, start: '', kind: g.kind, sec: g.cat, extras: [...(g.f || [])].filter((k: string) => !(k === 'mins' && g.by === 'hrs') && !(k === 'num' && g.by === 'num')) }
  if (g.per === 'a') { o.how = 'open'; o.n = null; o.at = 'none' } else if (g.kind === 'sent') { o.how = 'add'; o.unit = 'applications' } else if (g.by === 'num') { o.how = 'add'; o.unit = g.unit || '' } else if (g.by === 'hrs') { o.how = 'add'; o.unit = 'hours' }
  if (g.tier === 's') o.soft = 1
  if (g.per === 'w' && !o.soft) o.min = g.min || 0
  if (g.on) o.on = g.on
  ;['q', 'qs', 'x', 'list', 'ask', 'aim', 'aimn', 'ak', 'bd', 'art', 'out', 'pre', 'won', 'again', 'fresh', 'evm'].forEach(k => { if (g[k] !== undefined) (o as any)[k] = g[k] })
  if (g.unit && !o.unit) (o as any).un = g.unit; if (g.mins) (o as any).mins = g.mins; if (g.own) (o as any).own = 1; if (g.reg) (o as any).reg = 1; if (g.md) (o as any).md = g.md
  if (old.closed?.[g.id]) { o.st = 'done'; o.stAt = old.closed[g.id] }
  return JSON.parse(JSON.stringify(o)) }
const daily3 = (d: any): Goal => JSON.parse(JSON.stringify({ id: d.id, tpl: d.name, label: d.label, how: 'times', n: 1, unit: '', every: 'day', on: d.on, sh: d.sh, ic: d.ic, pic: d.pic, start: d.since || '', gone: d.end }))
const log3 = (l: any): Log => { const o = JSON.parse(JSON.stringify(l)); if (o.t === 'badge' || o.t === 'gold' || o.t === 'mile') return o; const m = minsOf(l); if (m != null) o.mins = m; if (o.n != null && !(['sent', 'num'].includes(o.k) || o.nu)) delete o.n; if (o.k === 'sent') o.un = 'applications'; return o }
export const canBring = (x: any) => !!x && Array.isArray(x.logs) && (x.v || 0) >= 3
export const fromV3 = (x: any): State => {
  if (x.v === 4) return { ...fresh(), ...x }
  const S: State = { ...fresh(), look: x.look || 'lotus', lb: x.lb ? 1 : 0, start: x.start || today(), secs: x.secs || [], days: JSON.parse(JSON.stringify(x.days || {})), minw: x.minw || {}, hob: x.hob || [], off: x.off || [], got: x.got || {}, done: { ...(x.done || {}) }, base: x.base || null, pre: x.pre, snaps: x.snaps || {}, dead: { ...(x.dead || {}) }, cu: x.cu || 0, drafts: [] }
  S.goals = (x.goals || []).map((g: any) => goal3(g, x)); S.past = (x.past || []).map((g: any) => ({ ...goal3(g, x), gone: g.gone || today(), si: g.si }))
  ;(x.dailies || []).forEach((d: any) => { const g = daily3(d); (d.end ? S.past : S.goals).push(g) })
  if (x.water) S.goals.push({ id: 'water', tpl: 'Drink {n} of water', label: 'Water', how: 'add', n: x.water / 1000, unit: 'L', every: 'day', sh: 'day', ic: 'water', start: '' })
  else if (Object.values(x.days || {}).some((d: any) => d.ml)) S.past.push({ id: 'water', tpl: 'Drink {n} of water', label: 'Water', how: 'add', n: 2, unit: 'L', every: 'day', sh: 'day', ic: 'water', start: '', gone: today() })
  S.logs = (x.logs || []).map(log3)
  // each thing kept under a number becomes a goal, and each time it was used becomes a log
  ;(x.limits || []).forEach((l: any) => { S.goals.push(JSON.parse(JSON.stringify({ id: l.id, tpl: l.n, how: 'under', at: l.per === 'a' || !l.per ? 'none' : undefined, n: l.max || 0, unit: '', every: l.per === 'w' ? 'week' : l.per === 'm' ? 'month' : null, start: l.from || '', by: l.to || undefined, sec: l.grp || undefined })));(l.log || []).forEach((d: string, i: number) => S.logs.push({ id: `${l.id}-${i}`, t: l.id, k: 'slip', d, title: l.n, n: 1, q: 1, u: 1, c: 1 })) })
  // unfinished logs come over too
  S.drafts = (x.drafts || []).filter((d: any) => d.t === 'gold' || S.goals.some(g => g.id === d.t)).map((d: any) => { const v = (k: string) => d.v?.['f-' + k] || '', o = d.o || {}, sent = x.goals?.find((g: any) => g.id === d.t)?.kind === 'sent'
    return { id: d.id, t: d.t, at: d.at || Date.now(), f: { n: o.n != null && (sent || v('n')) ? String(o.n) : '', mins: o.m != null ? String(o.m) : '', title: v('title'), note: v('note'), place: v('place'), who: v('who'), link: v('link'), next: v('next'), five: v('five') || v('five2'), co: v('co'), by: v('by'), genre: v('genre'), vid: v('vid'), read: v('read'), why: v('why'), cat: o.li || '', newcat: v('linew'), rate: o.rate || '', tag: o.tag || '', x: o.x || [], w: (d.w || []).filter((r: any) => r[0]), photo: d.photo || '', before: d.before || '', audio: d.audio || '', d: v('date') || today() } } })
  return oldLight(S) }
// bringing it over a second time adds what's new and leaves everything changed here alone
export const bring = (S: State, x: any): State => { const o = fromV3(x); if (!S.goals.length && !S.logs.length) return { ...o, owner: S.owner }
  const L = new Map(S.logs.map(l => [l.id, l])), ids = new Set([...S.goals, ...S.past].map(g => g.id)), bids = new Set(S.logs.map(l => l.bid).filter(Boolean))
  o.logs.forEach(l => { const h = L.get(l.id); if (S.dead[l.id] && S.dead[l.id] >= (l.u || 0)) return; if (!h) { if (l.bid && bids.has(l.bid)) return; L.set(l.id, l) } else if ((l.u || 0) > (h.u || 0)) L.set(l.id, l) })
  const days = { ...S.days }; Object.entries(o.days).forEach(([d, v]) => { days[d] = days[d] ? { ...v, ...Object.fromEntries(Object.entries(days[d]).filter(([, q]) => q)) } : v })
  const dropped = S.done.dropped || {}; return { ...S, logs: [...L.values()], days, goals: [...S.goals, ...o.goals.filter(g => !ids.has(g.id) && !dropped[g.id])], past: [...S.past, ...o.past.filter(g => !ids.has(g.id))], got: { ...o.got, ...S.got }, secs: [...new Set([...S.secs, ...o.secs])], snaps: { ...o.snaps, ...S.snaps }, base: S.base || o.base, light: [...S.light, ...o.light.filter(l => !S.light.some(x => x.id === l.id))], done: { ...o.done, ...S.done }, hob: S.hob.length ? S.hob : o.hob, start: S.start < o.start ? S.start : o.start } }
