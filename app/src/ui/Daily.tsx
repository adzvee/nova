// Dailies: the three shelves, and making or changing what sits on them.
import { useEffect, useRef, useState } from 'react'
import { guess, ICON, ICONS, ob } from '../art/art.js'
import { DAYS, today } from '../lib/dates'
import { avoid, brief, byId, dailies, isDaily, liveOn, retarget, shelfOf, title, type Goal } from '../lib/model'
import { make, place } from '../lib/make'
import { parse } from '../lib/parse'
import { DAILY } from '../lib/ideas'
import { act, S, snap, useNova } from '../lib/store'
import { convert, readNum, withU } from '../lib/units'
import { Art, say, Chips, Field, Go, Img, Num, Sheet, Step, takePic, Text } from './bits'
import { remove } from './Goal'
import { back, open, toast, ui } from './ui'
type Sh = 'am' | 'day' | 'pm'
const SHELF: [Sh, string][] = [['am', 'Morning'], ['day', 'All day'], ['pm', 'Night']]
const Pic = ({ g }: { g: Goal }) => g.pic ? <span className="fr on"><Img id={g.pic} alt="" /></span> : <Art k={'ob1' + (g.ic || guess(g.tpl))} make={() => ob(g.ic || guess(g.tpl), 1)} />
const name = (g: Goal) => title(g).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const fromText = (s: string) => place(parse(s), 'day')
/* ---------- the shelves ---------- */
export const DailiesSheet = () => { useNova(); const [ideas, show] = useState<Sh | ''>(''), t = today(), mine = S.goals.filter(g => isDaily(g) && g.id !== 'water' && liveOn(g, g.start > t ? g.start : t)), w = S.goals.find(g => g.id === 'water'), ml = w ? Math.round(convert(w.n!, w.unit, 'ml')) : 0
  const water = (v: number) => act(s => { s.done.hi = 1; const i = s.goals.findIndex(g => g.id === 'water'), past = s.past.find(g => g.id === 'water'); if (v <= 0) { if (i >= 0) { const g = s.goals[i]; s.goals.splice(i, 1); s.past = [...s.past.filter(x => x.id !== 'water'), { ...g, gone: t }] } return } if (i >= 0) s.goals[i] = retarget(s.goals[i], { n: v / 1000, unit: 'L' }); else { s.past = s.past.filter(x => x.id !== 'water'); const { gone: _, ...old } = past || {} as Goal; s.goals.push({ ...old, id: 'water', tpl: 'Drink {n} of water', label: 'Water', how: 'add', n: v / 1000, unit: 'L', every: 'day', sh: past?.sh || 'day', ic: 'water', start: past ? past.start : t }) } })
  const add = ([text, ic, label]: (typeof DAILY)['am'][0], sh: Sh) => act(s => { const g = make(fromText(text).p, s); g.sh = sh; g.ic = ic; if (label) g.label = label; s.goals.push(g); s.done.hi = 1 })
  return <Sheet title="dailies" tail={<Go on={back}>done</Go>}><p>Things you want to do most days. {say('Tick them off as you go.', 'Each one sits on a shelf and fills with colour when you tick it.')}</p>
    {SHELF.map(([sh, n]) => { const a = mine.filter(g => shelfOf(g) === sh), left = DAILY[sh].filter(([x]) => { const k = name(make(fromText(x).p, S)); return !S.goals.some(g => name(g) === k) }); return <div className="f shf" key={sh}><span className="lb">{n}</span><div className="rowi"><button className="addi" aria-label={`Add your own, ${n.toLowerCase()}`} onClick={() => open({ k: 'daily', sh })}><span>+</span><small>Your own</small></button>{a.map(g => <button key={g.id} aria-label={`Change ${title(g)}`} onClick={() => open({ k: 'daily', id: g.id })}><Pic g={g} /><small>{brief(g)}</small></button>)}</div>
      {left.length ? <button className="link" aria-expanded={ideas === sh} onClick={() => show(ideas === sh ? '' : sh)}>Need ideas?</button> : null}{ideas === sh && left.length ? <div className="chips">{left.map(x => <button className="chip" key={x[0]} onClick={() => add(x, sh)}>+ {x[0]}</button>)}</div> : null}</div> })}
    <Field l="Water a day (0 to leave it out)" group><Step label="Water a day" v={ml} lo={0} hi={6000} by={100} on={v => water(!ml ? (v > 0 ? 2000 : 0) : v < 500 ? 0 : v)} show={`${ml / 1000} L`} /></Field></Sheet> }
/* ---------- one daily ---------- */
export const DailySheet = ({ id, sh = 'day', text = '' }: { id?: string; sh?: Sh; text?: string }) => { useNova(); const o = id ? byId(S, id) : undefined, was = o ? title(o) : text, [s, setS] = useState(was), [f, setF] = useState(() => { const g = o || make(fromText(text).p, S); return { sh: o ? shelfOf(o) : g.sh && text ? g.sh : sh, on: g.on || [0, 1, 2, 3, 4, 5, 6], ic: g.ic || 'candle', pic: g.pic || '', auto: !o } }), [x, setX] = useState<Partial<Goal>>({}), up = (v: Partial<typeof f>) => setF(q => ({ ...q, ...v })), strip = useRef<HTMLDivElement>(null)
  const same = !!o && s.trim() === was, r = fromText(s), g: Goal = { ...(same ? o! : make(r.p, S)), ...x }, other = !same && !!s.trim() && (r.at !== 'day' || r.bad), to = r.at === 'day' ? 'week' : r.at, lim = r.p.how === 'under'
  const type = (v: string) => { setS(v); setX({}); const q = fromText(v).p; if (f.auto) up({ ic: v.trim() ? guess(v) : 'candle', ...(q.on ? { on: q.on } : {}), ...(q.sh ? { sh: q.sh } : {}) }) }
  // while you type, the matching drawing is picked and brought into view, until you pick one yourself
  useEffect(() => { if (!s.trim()) return; const e = strip.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b) e.scrollTo({ left: b.offsetLeft - e.offsetLeft - e.clientWidth / 2 + 40 }) }, [f.ic, f.pic])
  const save = () => { if (!s.trim()) return toast('Give it a name first.'); if (other) return toast(r.bad ? 'That isn’t an every day thing.' : lim ? 'That’s a limit.' : `That’s a ${to}ly goal.`); if (!f.on.length) return toast('Pick at least one day.'); if (g.how === 'add' && !(g.n! > 0)) return toast('Put the number in first.'); const u = snap(), on = f.on.length === 7 ? undefined : f.on
    const n: Goal = JSON.parse(JSON.stringify({ ...(o && !same ? { ...o, label: undefined, size: undefined, thing: undefined, total: undefined, tpl: g.tpl, how: g.how, n: g.n, unit: g.unit, ...(g.size ? { size: g.size } : {}), ...(g.thing ? { thing: g.thing } : {}), ...(g.total ? { total: true } : {}) } : g), every: 'day', sh: f.sh, on, ic: f.ic, pic: f.pic || undefined })); if (!o && n.id === 'water') n.ic = 'water'
    act(q => { q.done.hi = 1; if (o) { const i = q.goals.findIndex(k => k.id === o.id), k = retarget(o, { ...n, on: on as any }); Object.keys(k).forEach(y => { if (!(y in n) && y !== 'was') delete (k as any)[y] }); q.goals[i] = k } else q.goals.push(n) }); back(); if (o || ui.layers.at(-1)?.k !== 'dailies') toast(o ? 'Changed.' : say('Added to your dailies.', `On your ${f.sh === 'am' ? 'morning' : f.sh === 'pm' ? 'night' : 'all day'} shelf.`), u) }
  return <Sheet title={o ? 'change daily' : 'my own daily'} tail={<Go on={save}>save</Go>}>
    <Field l="What is it?"><Text v={s} on={type} ph="Pray, walk the dog, call mum" max={60} auto={!o && !text} /></Field>
    {other ? <div className="warn"><p>{r.bad ? 'That isn’t something you do every day, so it can’t ' + say('be a daily.', 'sit on a shelf.') : lim ? 'That’s a limit, so it can’t ' + say('be a daily.', 'sit on a shelf.') : `That’s a ${to}ly goal, so it can’t ${say('be a daily.', 'sit on a shelf.')}`}</p>{r.bad ? null : <button className="link" onClick={() => open({ k: 'add', at: lim ? 'limit' : to as 'week' | 'month', text: s }, true)}>Add it to my {lim ? 'limits' : to} instead</button>}</div>
      : s.trim() && (g.how === 'add' || g.how === 'under' && g.n) ? <Field l={g.how === 'under' ? 'The most you’ll have in a day' : g.unit === 'steps' ? 'How many steps a day?' : 'How much a day?'} group><Num v={g.n == null ? '' : String(g.n)} on={v => setX({ ...x, n: readNum(v) })} u={g.unit} onU={u => setX({ ...x, unit: u, n: g.n == null ? null : +convert(g.n, g.unit, u).toFixed(2) })} label="How much a day" /></Field>
      : s.trim() && g.how === 'times' && (g.n || 1) > 1 ? <Field l="How many times a day?" group><Step label="How many times a day" v={g.n || 1} on={n => setX({ ...x, n })} hi={20} /></Field>
      : s.trim() && avoid(g) ? <p className="tip">Tick it if you kept to it that day.</p> : g.size && !o ? <p className="tip">One tap ticks it off once you’ve done your {withU(g.size.n, g.size.unit)}.</p> : null}
    <Field l={say('What time of day?', 'Which shelf?')} group><Chips o={SHELF} v={f.sh} on={v => up({ sh: v as Sh, auto: false })} /></Field>
    <Field l="Which days?" group><div className="days">{DAYS.map((d, i) => <button key={d} aria-label={d} aria-pressed={f.on.includes(i)} onClick={() => up({ on: f.on.includes(i) ? f.on.filter(y => y !== i) : [...f.on, i].sort() })}>{d[0]}</button>)}</div></Field>
    <div className="f looksl"><span className="lb">What does it look like?</span><div className="ics" ref={strip}><label className="phb" aria-pressed={!!f.pic}><span className="fr on">{f.pic ? <Img id={f.pic} alt="Your photo" /> : <i>+</i>}</span><small>My photo</small><input type="file" accept="image/*" aria-label="Use my own photo" onChange={e => takePic(e, v => up({ pic: v, auto: false }))} /></label>{ICONS.map(k => <button key={k} aria-label={ICON(k)![0]} aria-pressed={!f.pic && f.ic === k} onClick={() => up({ ic: k, pic: '', auto: false })}><Art k={'ob1' + k} make={() => ob(k, 1)} /></button>)}</div></div>
    {o ? <Go ghost c="rm" on={() => { back(); remove(o.id) }}>{say('Remove it', 'Take it off my shelf')}</Go> : null}</Sheet> }
export { dailies }
