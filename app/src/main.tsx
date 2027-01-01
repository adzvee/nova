import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { bloom, glass, lotusIcon, simple, wear } from './art/art.js'
import { add, today } from './lib/dates'
import { settle } from './lib/badges'
import * as cloud from './lib/cloud'
import { act, bringHere, bump, load, oldHere, oldLogin, S, sweep, useNova, write, writeNow } from './lib/store'
import { Account, BadgeSheet, Badges, Base, Bring, CloseMonth, Colours, GoalsSheet, Light, Limits, Mail, More, Pass, Timeline, Whose } from './ui/Pages'
import { AddSheet, AnySheet, LimitSheet, EditSheet, GoalPage, HeldSheet } from './ui/Goal'
import { asks, AskSheet, Home, DaySheet } from './ui/Home'
import { DailiesSheet, DailySheet } from './ui/Daily'
import { LogSheet } from './ui/Log'
import { OpenLog } from './ui/cards'
import { Art, Fit, Sheet } from './ui/bits'
import { Change, Code, HomeStep, Keep, Moved, Notif, Privacy, RemindSheet, Settings, Unlock, Want } from './ui/Settings'
import * as push from './lib/push'
import { close, open, page, tab, toast, ui, type Layer } from './ui/ui'
import './style.css'
const ICO = { home: 'M12 2L2 11h3v10h5v-6h4v6h5V11h3z', time: 'M3 2h9v12H3zM14 2h7v7h-7zM14 11h7v11h-7zM3 16h9v6H3z', badge: 'M12 1l3.2 6.7 7.300 1-5.300 5.100 1.300 7.300L12 17.600 5.500 21.100l1.300-7.300L1.500 8.700l7.300-1z', more: 'M12 12C7 9 7 4 12 1c5 3 5 8 0 11zM12 12c3-5 8-5 11 0-3 5-8 5-11 0zM12 12c5 3 5 8 0 11-5-3-5-8 0-11zM12 12c-3 5-8 5-11 0 3-5 8-5 11 0z' }
const Top = ({ l }: { l: Layer }) => { switch (l.k) { case 'log': return <LogSheet id={l.id} draft={l.draft} edit={l.edit} day={l.d} />; case 'gold': return <LogSheet id="gold" draft={l.draft} edit={l.edit} />; case 'add': return l.at === 'any' ? <AnySheet text={l.text} /> : l.at === 'limit' ? <LimitSheet text={l.text} /> : <AddSheet at={l.at} text={l.text} />; case 'limits': return <Limits />; case 'dailies': return <DailiesSheet />; case 'daily': return <DailySheet id={l.id} sh={l.sh} text={l.text} />; case 'ask': return <AskSheet />; case 'goal': return <GoalPage id={l.id} />; case 'edit': return <EditSheet id={l.id} />; case 'held': return <HeldSheet id={l.id} />; case 'open': return <OpenLog id={l.id} />; case 'badge': return <BadgeSheet id={l.id} />; case 'goals': return <GoalsSheet />; case 'colours': return <Colours first={l.first} />; case 'light': return <Light />; case 'day': return <DaySheet d={l.d} />; case 'base': return <Base redo={l.redo} />; case 'account': return <Account email={l.email} />; case 'moved': return <Moved email={l.email} />; case 'bring': return <Bring />; case 'whose': return <Whose why={l.why} />; case 'pass': return <Pass />; case 'mail': return <Mail email={l.email} />; case 'settings': return <Settings />; case 'notif': return <Notif />; case 'remind': return <RemindSheet g={l.g} id={l.id} />; case 'home': return <Sheet title="nova on your home screen"><HomeStep /></Sheet>; case 'want': return <Want />; case 'privacy': return <Privacy />; case 'code': return <Code />; case 'unlock': return <Unlock />; case 'change': return <Change />; case 'keep': return <Keep />; case 'close': return <CloseMonth m={l.m} />; case 'info': return <Sheet title={l.title}><p>{l.text}</p></Sheet> } }
// on an iPhone, the very first thing is getting Nova onto the Home Screen, because nothing added in Safari comes along later
const First = () => <section className="full party" role="dialog" aria-modal="true" aria-label="Put Nova on your Home Screen"><Art k="hello" make={() => glass(1, { n: 12 })} c="pt" /><p className="scr">Nova</p><div className="t"><Fit t="first, put it on your home screen" c="var(--tx)" m={18} cap={34} /></div><HomeStep /><button className="ghost" onClick={() => { ui.here = true; bump() }}>Use it here for now</button></section>
// the first thing anyone sees. One tap and they're in: nothing to set up first
const Hello = () => <section className="full party" role="dialog" aria-modal="true" aria-label="Nova"><Art k="hello" make={() => glass(1, { n: 12 })} c="pt" /><p className="scr">Nova</p><div className="t"><Fit t={`${today().slice(0, 4)} starts here`} c="var(--tx)" m={16} cap={40} /></div><button className="go lime" onClick={() => { act(s => { s.done.hi = 1 }); open({ k: 'colours', first: 1 }) }}>start</button><button className="ghost" onClick={() => open({ k: 'account' })}>I already have a Nova</button></section>
// once a day, when Nova opens: days nobody said anything about, or a hello after a break
const maybeAsk = () => { if (!S.done.hi || ui.layers.length || ui.party.length || document.hidden || S.done.asked === today()) return; const q = asks(); if (q.away || q.Q.length) { act(s => { s.done.asked = today() }); return open({ k: 'ask' }) }
  if (wantNow(1)) { push.put({ asked: 1 }); return open({ k: 'want' }) }
  // once, about a week in
  if (!cloud.C.ses && !push.P.acc && S.goals.length && push.P.first <= add(today(), -7)) { push.put({ acc: 1 }); open({ k: 'keep' }) } }
// "want reminders?" is only ever asked once on a phone: after three things are in, or when they go to another page with fewer
const wantNow = (n: number) => !push.P.asked && push.can() && !push.needsHome() && Notification.permission !== 'denied' && S.goals.length >= n && push.fitting().length > 0
let at = ''
const App = () => { useNova(); wear(S.look); const half = S.drafts.filter(d => d.t === 'gold').length, l = ui.layers.at(-1), w = simple() ? undefined : ui.party[0], hello = !l && !w && !S.done.hi && !S.goals.length && !S.logs.length
   useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (ui.party.length) { ui.party = ui.party.slice(1); bump() } else if (ui.layers.length) close() }; addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [])
  const here = ui.tab + ui.hp, n = S.goals.length, free = !l && !ui.party.length && !hello; useEffect(() => { const moved = at && at !== here; at = here; if (!free || !(moved ? wantNow(1) : wantNow(3))) return; const w = setTimeout(() => { if (!ui.layers.length && !ui.party.length) { push.put({ asked: 1 }); open({ k: 'want' }) } }, moved ? 350 : 700); return () => clearTimeout(w) }, [here, n, free])
  const Tab = ({ k, t }: { k: keyof typeof ICO; t: string }) => <button onClick={() => tab(k as any)} aria-current={ui.tab === k ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICO[k]} /></svg>{t}</button>
  // the Simple looks say it in the line at the bottom instead of taking over the screen
  const plain = simple(); useEffect(() => { if (!plain || !ui.party.length) return; const q = ui.party, b = q.filter(x => x.pre === 'Unlocked' || x.pre === 'Hidden badge').map(x => x.name.replace(/ shelf$/, '')), s = [q.some(x => x.bloom) ? 'Every weekly goal is done.' : '', b.length ? `Badge${b.length > 1 ? 's' : ''} earned: ${b.join(', ')}.` : ''].filter(Boolean).join(' '), o = ui.toast; ui.party = []; if (s) toast(o ? `${o.text} ${s}` : s, o?.act, o?.label); else bump() })
  return <><main id="view" key={ui.tab} inert={!!(l || w || hello)} className={ui.tab === 'time' || ui.tab === 'badge' ? 'fade' : ''}>{ui.tab === 'home' ? <Home /> : ui.tab === 'time' ? <Timeline /> : ui.tab === 'badge' ? <Badges /> : <More />}</main>
    <nav id="nav" aria-label="Main" inert={!!(l || w || hello)}><Tab k="home" t="Home" /><Tab k="time" t="Timeline" /><button className="log" aria-label={half ? `Gold star, ${half} unfinished` : 'Gold star'} onClick={() => open({ k: 'gold' })}><Art k="lot" make={lotusIcon} />Gold star{half ? <i className="dn">{half}</i> : null}</button><Tab k="badge" t="Badges" /><Tab k="more" t="More" /></nav>
    {l ? <div className="layer" key={ui.layers.length + JSON.stringify(l)}><Top l={l} /></div> : null}
    {w ? <section className="full party" role="dialog" aria-modal="true" key={w.pre + w.name}><Art k={`pt${w.n}${w.set}${w.label}`} make={() => w.bloom ? bloom(1, 0) : glass(1, { n: w.n, set: w.set, label: w.label || '' })} c="pt" /><p className="scr">{w.pre}</p><div className="t"><Fit t={w.name} c="var(--tx)" m={15} cap={40} /></div><p>{w.sub}</p><button className="go lime" autoFocus onClick={() => { ui.party = ui.party.slice(1); bump() }}>continue</button></section> : null}
    {hello ? push.needsHome() && !ui.here ? <First /> : <Hello /> : null}
    {ui.toast && !w ? <div id="toast" role="status" key={ui.toast.key}><span>{ui.toast.text}</span>{ui.toast.act ? <button onClick={() => { const f = ui.toast!.act!; ui.toast = null; f(); bump() }}>{ui.toast.label}</button> : null}</div> : null}</> }
// keep the page above the phone's keyboard, so the button at the bottom stays in reach
const fitKeys = () => { const v = window.visualViewport; if (!v) return; const f = () => { const k = innerHeight - v.height > 120; document.documentElement.style.setProperty('--h', k ? v.height + 'px' : '100%'); document.documentElement.classList.toggle('keys', k); if (k) scrollTo(0, 0) }; v.addEventListener('resize', f); v.addEventListener('scroll', () => document.documentElement.classList.contains('keys') && scrollTo(0, 0)) }
;(async () => { const root = document.getElementById('app')!
  try { await load(); await cloud.loadC(); await push.loadP() } catch { root.textContent = 'Nova can’t save on this browser. Open it in Safari or Chrome, not in a private tab.'; return }
  // the first time this version opens on a phone that had the one before it, everything is copied in. The old copy is only read, never changed
  let moved: { email?: string } | null = null
  if (!push.P.moved) { const x = await oldHere(); if (x) { const p = document.createElement('p'); p.className = 'wait'; p.textContent = 'Updating your Nova…'; root.replaceChildren(p)
    try { await bringHere(x); await writeNow(); const o = await oldLogin(); if (o) cloud.wasHere(o.uid); await push.put({ moved: 1 }); moved = { email: cloud.C.ses ? undefined : o?.email } } catch { const b = document.createElement('button'); b.className = 'go'; b.textContent = 'try again'; b.onclick = () => location.reload(); p.textContent = 'Nova couldn’t finish updating. Nothing is lost. Your phone may be low on space.'; root.append(b); return } root.replaceChildren() } }
  cloud.ask.whose = why => { if (!ui.layers.some(l => l.k === 'whose')) open({ k: 'whose', why }) }; cloud.ask.old = () => open({ k: 'bring' }, ui.layers.at(-1)?.k === 'account')
  const layer = (k: 'code' | 'unlock') => { if (ui.layers.some(l => l.k === k)) return; const t = ui.toast; open({ k }, ui.layers.at(-1)?.k === 'account'); ui.toast = t; bump() }; cloud.ask.code = () => layer('code'); cloud.ask.unlock = () => layer('unlock')
  const goTo = (g: string) => { ui.party = []; ui.layers = []; g.startsWith('goal:') ? open({ k: 'goal', id: g.slice(5) }) : page(['today', 'week', 'month'].indexOf(g)) }, q = new URLSearchParams(location.search).get('go')
  const won = settle(S); if (won.length) ui.party = won; cloud.note(); write(); wear(S.look); createRoot(root).render(<App />); fitKeys(); navigator.storage?.persist?.().catch(() => {})
  if (q) { history.replaceState(null, '', location.pathname); if (/^(today|week|month|goal:.+)$/.test(q)) goTo(q) } navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.go) goTo(e.data.go) })
  const m = cloud.fromEmail(); if (m === 'reset') open({ k: 'pass' }); else if (m === 'expired') open({ k: 'info', title: 'that link has expired', text: 'Ask for a new one under More, settings, then account.' }); else if (m === 'ok') open({ k: 'info', title: 'your email is set', text: 'Go back to Nova on your home screen and sign in there.' })
  let day = today(); const wake = () => { if (document.hidden) return; if (day !== today()) { day = today(); bump() } maybeAsk() }; document.addEventListener('visibilitychange', () => { wake(); cloud.soon(document.hidden ? 0 : 400) }); setInterval(wake, 60000); addEventListener('online', () => cloud.soon(500)); addEventListener('offline', bump)
  if (cloud.C.code) cloud.ask.code(); push.watch(); cloud.sync(); sweep().catch(() => { }); if (moved) open({ k: 'moved', ...moved }); else if (!m) maybeAsk()
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('sw.js').catch(() => { }) })()
export { toast }
