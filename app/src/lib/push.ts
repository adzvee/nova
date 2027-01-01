// Notifications. The phone works out what to say and when, locks the wording with a key that never leaves it, and hands the list over to be sent at those times.
import { post, pushKey } from './cloud'
import { today } from './dates'
import { b64, newKey, sealText, un64 } from './lock'
import { KINDS, fits, plan } from './remind'
import { bump, db, onBump, S } from './store'
export let P: { first: string; on?: 1; asked?: 1; acc?: 1; id?: string; secret?: string; key?: string; sent?: string; late?: 1 } = { first: '' }
const keep = () => db('state', 'readwrite', s => s.put(JSON.stringify(P), 'push')).catch(() => {})
export const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
export const installed = () => (navigator as any).standalone === true || matchMedia('(display-mode: standalone)').matches
export const needsHome = () => iphone && !installed()
export const can = () => 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator
export const blocked = () => can() && Notification.permission === 'denied'
export const isOn = () => !!P.on && can() && Notification.permission === 'granted'
export const fitting = () => KINDS.filter(k => fits(S, k))
export const put = (x: Partial<typeof P>) => { Object.assign(P, x); keep(); bump() }
export const loadP = async () => { const k = await db<string>('state', 'readonly', s => s.get('push')); if (k) P = JSON.parse(k); if (!P.first) { P.first = today(); keep() } }
const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(Error('helper')), 8000))])
const b64u = (s: string) => un64(s.replace(/-/g, '+').replace(/_/g, '/'))
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && b64(new Uint8Array(a)) === b64(b)
const ring = async () => { const m = (await ready()).pushManager, old = await m.getSubscription(), k = b64u(await pushKey()); if (old && same(old.options.applicationServerKey, k)) return old; await old?.unsubscribe(); return m.subscribe({ userVisibleOnly: true, applicationServerKey: k }) }
let t: any, busy: Promise<boolean> | null = null
// hand over the next two weeks. Skipped when nothing has changed since last time
const send = async (test = false, live = false): Promise<boolean> => { if (!isOn()) return false; const now = Date.now(), list = plan(S, now), sig = today() + JSON.stringify(list); if (!test && P.sent === sig) return true
  try { const s = (await ring()).toJSON(), key = await crypto.subtle.importKey('raw', un64(P.key!), 'AES-GCM', true, ['encrypt']), all = [...(test ? [{ at: now + 4000, t: 'Nova', b: 'This is what a reminder looks like.', go: 'today' }] : []), ...list].slice(0, 150), jobs = await Promise.all(all.map(async n => ({ at: n.at, b: await sealText(key, { t: n.t, b: n.b, go: n.go }) }))), body = { op: 'set', id: P.id, secret: P.secret, sub: { endpoint: s.endpoint, keys: s.keys }, jobs }
    const r = await post(body, live && JSON.stringify(body).length < 60000); if (!r.ok) throw Error('sending ' + r.status); P.sent = sig; if (P.late) { delete P.late; bump() } keep(); return true }
  catch { if (!P.late) { P.late = 1; keep(); bump() } return false } }
export const update = (test = false, live = false) => { clearTimeout(t); t = 0; return busy = (busy || Promise.resolve(true)).then(() => send(test, live)) }
// must be called straight from a tap, or iPhones won't show the question
export const turnOn = async (): Promise<'on' | 'later' | 'no'> => { const a = await Notification.requestPermission(); P.asked = 1; if (a !== 'granted') { put({}); return 'no' } if (!P.id) { P.id = crypto.randomUUID(); P.secret = b64(crypto.getRandomValues(new Uint8Array(32))) } P.key ??= b64(new Uint8Array(await crypto.subtle.exportKey('raw', await newKey()))); P.on = 1; delete P.sent; await keep(); bump(); return await update() ? 'on' : 'later' }
export const turnOff = async () => { const { id, secret } = P; delete P.on; delete P.sent; delete P.late; put({}); try { await (await (await ready()).pushManager.getSubscription())?.unsubscribe() } catch { /* already gone */ } try { if (id) await post({ op: 'off', id, secret }) } catch { /* it stops by itself: with the subscription gone, the first one that fails removes this phone */ } }
export const watch = () => { onBump(() => { if (P.on) { clearTimeout(t); t = setTimeout(update, 4000) } }); addEventListener('online', () => update()); document.addEventListener('visibilitychange', () => { update(false, document.hidden) }); update() }
