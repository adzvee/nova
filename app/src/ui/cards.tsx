// The scrapbook: how each log looks on the timeline, and what opens when it's tapped.
import { ART, burst, COV, cover, env, glass, plate, simple, star, tapeS, vinyl } from '../art/art.js'
import { long, short } from '../lib/dates'
import { anyGoal, brief, title, type Log } from '../lib/model'
import { act, S, snap, useNova } from '../lib/store'
import { withU } from '../lib/units'
import { Art, Fit, Full, Go, Img, Sound, Tape, X } from './bits'
import { back, open, toast } from './ui'
import { Loglist } from './Simple'
const PH: [string, number][] = [['', 214], ['arch', 222], ['', 168], ['', 236]], hash = (l: Log) => { let h = 0; for (const c of String(l.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export const nameOf = (l: Log) => ({ gold: 'Gold Star', badge: 'Badge unlocked', mile: 'Finished' } as any)[l.t] || (() => { const g = anyGoal(S, l.t); return g ? brief(g) : l.gn || '' })()
const also = (l: Log) => (l.also || []).map(a => anyGoal(S, a)).filter(Boolean).map(g => brief(g!)), wu = () => S.lb ? 'lb' : 'kg'
export const hasPic = (l: Log) => !!(l.photo || l.before || l.k === 'album')
export const Pic = ({ l }: { l: Log }) => l.photo || l.before ? <Img id={(l.photo || l.before)!} alt={l.title} /> : l.k === 'album' ? <Art k={'cov' + (l.cov || 0) % 4} make={() => cover(l.cov || 0)} /> : <Art k={'art' + l.k} make={ART.lotus} />
// the number on a badge earned earlier
export const needOf = (l: Log) => l.lb || (/-aim\d+$/.test(l.bid || '') ? 100 : +(l.bid?.match(/-(\d+)(?:places|months)?$/) || [])[1]! || ({ am: 14, pm: 14, h2o: 14, app: 50 } as any)[l.bid || ''] || '')
const nums = (l: Log) => [l.n != null && l.k !== 'slip' ? withU(l.n, l.un) : '', l.mins ? withU(l.mins, 'min') : ''].filter(x => x && x !== l.title)
export const Card = ({ l }: { l: Log }) => { const h = hash(l), d = l.d.slice(2).split('-'), rot = [-1.6, 1.2, -.7, 1.8][h % 4], tg = [nameOf(l), ...also(l)].filter(x => x !== l.title).join(', '), im = hasPic(l)
  const B = ({ c = '', children }: any) => <button className={'it ' + c} onClick={() => open({ k: 'open', id: l.id })} style={{ transform: `rotate(${rot}deg)` }}>{children}</button>
  if (l.k === 'album') return <B><div className="lp"><Art c="v" k={'vin' + (l.cov || 0) % 4} make={() => vinyl(COV[(l.cov || 0) % 4][0])} /><div className="art"><Pic l={l} /></div></div><small><b>{l.title}</b>{l.by ? <><br />{l.by}</> : null}</small></B>
  if (l.t === 'badge') return <B><Art k={`gl${l.pn}${l.b}`} make={() => glass(1, { n: l.pn || 9, set: l.b || 'gold' })} /><Fit t={l.title} c="var(--blush)" m={14} /></B>
  if ((l.t === 'gold' || l.t === 'mile') && !im) return <B c="seal"><Art k="burst" make={burst} /><div className="ti"><Art c="stw" k="star" make={() => star('var(--f4c535)')} /><Fit t={l.title} c="var(--f4c535)" m={11} cap={44} /></div></B>
  if (im) { const [c, ht] = PH[h % 4]; return <B c={'ph ' + c}>{c ? null : <Tape />}<div className="in"><div className="art" style={{ height: ht }}><Pic l={l} /></div>{c ? null : <span className="stamp">{d[1]} {d[2]} '{d[0]}</span>}<div className="ti"><Fit t={l.title} c={l.t === 'gold' ? 'var(--f4c535)' : ['var(--ffd84d)', 'var(--fff1e0)', 'var(--pt)'][h % 3]} /></div></div><small>{[tg, ...nums(l)].filter(Boolean).join(', ')}</small></B> }
  if (l.w?.length) return <B><Art k={`pl${Math.max(...l.w.map(x => x[1]))}${h % 2}`} make={() => plate(Math.max(...l.w!.map(x => x[1])), h % 2 ? 'var(--ff7d3c)' : 'var(--ff5cad)')} /><small className="ctr"><b>{l.title}</b>{l.w.map(([n, k]) => <span key={n}><br />{n} {k} {wu()}</span>)}{l.up ? <><br /><b style={{ color: 'var(--lime)' }}>Heavier than last time</b></> : null}</small></B>
  if (l.k === 'sent') return <B><Art k={`env${l.n}${h % 2}`} make={() => env(l.n || 1, h % 2 ? 'var(--d3ea5c)' : 'var(--ffb3d6)')} /><small>{nameOf(l)}</small></B>
  if (l.k === 'learn') return <B><div className="mag"><div className="scr">{l.cat || 'Topic'}</div><Fit t={l.title} c="var(--a80f5f)" />{l.five ? <p>{l.five.length > 90 ? l.five.slice(0, 88).replace(/\s\S*$/, '') + '…' : l.five}</p> : null}</div></B>
  if (l.audio || ['voice', 'rehearse', 'present'].includes(l.k || '')) return <B><Art k="tape" make={tapeS} /><small><b>{l.title}</b><br />{tg}</small></B>
  return <B><div className="tick"><Fit t={l.title} c="var(--2b0016)" /><small>{[tg, ...nums(l)].filter(Boolean).join(', ')}</small></div></B> }
const tall = (l: Log) => l.k === 'album' ? 200 : l.t === 'badge' ? 230 : hasPic(l) ? PH[hash(l) % 4][1] + 22 : l.w?.length ? 260 : l.t === 'gold' || l.t === 'mile' ? 180 : l.k === 'learn' ? 240 : 150
export const mas = (ls: Log[]) => { if (simple()) return <Loglist ls={ls} />; const c: Log[][] = [[], []], h = [0, 26]; ls.forEach(l => { const k = h[1] < h[0] ? 1 : 0; c[k].push(l); h[k] += tall(l) + 22 }); return <div className="mas">{c.map((a, i) => <div key={i}>{a.map(l => <Card l={l} key={l.id} />)}</div>)}</div> }
const Row = ({ a, b }: { a: string; b?: any }) => b ? <div className="li"><b>{a}</b><span>{b}</span></div> : null
/* ---------- one log, opened ---------- */
export const OpenLog = ({ id }: { id: string }) => { useNova(); const l = S.logs.find(l => l.id === id); if (!l) return null; const im = hasPic(l), g = anyGoal(S, l.t), auto = l.t === 'badge' || l.auto
  return <Full><X b />{l.t === 'badge' ? <div className="big art bdg"><Art k={`gl${l.pn}${l.b}`} make={() => glass(1, { n: l.pn || 9, set: l.b })} /></div> : im ? <div className="big art"><Pic l={l} /><span className="stamp">{l.d.slice(5, 7)} {l.d.slice(8)} '{l.d.slice(2, 4)}</span></div> : l.t === 'gold' || l.t === 'mile' ? <div className="big art bdg str"><Art k="star" make={() => star('var(--f4c535)')} /></div> : <div style={{ height: 66, flex: 'none' }} />}
    <div className="bd2"><div className={'t ' + (im || l.t === 'badge' || l.t === 'gold' || l.t === 'mile' ? '' : 'flat')}><Fit t={simple() && l.t === 'badge' ? l.title.replace(/ shelf$/, '') : l.title} c="var(--ff8cc6)" m={18} cap={34} /></div><p>{[nameOf(l), ...also(l), l.tag, l.cat === l.title ? '' : l.cat, long(l.d)].filter(x => x && x !== l.title).join(', ')}</p>
      {l.photo && l.before ? <div><span className="lb">Before</span><div className="bfr"><Img id={l.before} alt="Before" /></div></div> : null}{l.audio ? <Sound id={l.audio} /> : null}
      {l.w?.map(([n, k]) => <Row key={n} a={n} b={`${k} ${wu()}`} />)}<Row a="How much" b={l.n != null && l.k !== 'slip' && withU(l.n, l.un) !== l.title ? withU(l.n, l.un) : ''} /><Row a="How long" b={l.mins && withU(l.mins, 'min') !== l.title ? withU(l.mins, 'min') : ''} /><Row a="Page" b={l.pg} /><Row a="With" b={l.who && !l.title.includes(l.who) ? l.who : ''} /><Row a="Where" b={l.place && l.place !== l.title ? l.place : ''} /><Row a="Artist" b={l.by} /><Row a="Genre" b={l.genre} /><Row a="Companies" b={l.co} /><Row a="Rating" b={l.rate ? l.rate + ' of 5' : ''} />{l.tk?.map(t => <Row key={t} a={t} b="Yes" />)}<Row a="Link" b={l.link} /><Row a="Next one" b={l.next ? short(l.next) : ''} /><Row a="Video" b={l.vid} /><Row a="Article" b={l.read} />
      {[l.five, l.why, l.note].filter(Boolean).map((p, i) => <p key={i} className="wr">{p}</p>)}
      <Go on={() => act(s => { const x = s.logs.find(q => q.id === id)!; x.pin = x.pin ? 0 : 1 })}>{l.pin ? 'pinned' : 'pin this one'}</Go>
      {auto ? null : <div className="acts">{l.t === 'mile' ? null : <button className="act" onClick={() => open(l.t === 'gold' ? { k: 'gold', edit: id } : { k: 'log', id: l.t, edit: id })}>Edit</button>}<button className="act rm" onClick={() => { const u = snap(); back(); act(s => { s.logs = s.logs.filter(x => x.id !== id) }); toast('Deleted.', u) }}>Delete</button></div>}{g && l.t !== 'badge' ? <button className="link" onClick={() => open({ k: 'goal', id: g.id })}>Everything for {title(g)}</button> : null}</div></Full> }
