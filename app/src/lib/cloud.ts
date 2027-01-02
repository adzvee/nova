// Saving online. The phone is the main copy and works without internet; this keeps an account in step with it.
// The address and key below are meant to be public. What protects people's things is the rules in the database: signed out you can read nothing,
// and signed in you can only reach your own row and your own folder of files. What's in them is locked on the phone before it's sent (see lock.ts).
import { iso, mname } from './dates'
import { fresh, type State } from './model'
import { canBring } from './migrate'
import { b64, byCode, byPass, type Keys, type Locked, makeKeys, newCode, newKey, openFile, openText, sealFile, sealText, un64, withCode, withPass } from './lock'
import { bringIn, bump, db, empty, hooks, S, setState, usedMedia, write } from './store'
const URL0 = 'https://uzbdyokeesetefwgigwh.supabase.co', KEY = 'sb_publishable_4pYYeamAdbuikSiDQIFBhQ_Qc_a6-4p', HOME = location.origin + location.pathname.replace(/[^/]*$/, '')
const ROW = 'nova_next', OLD = 'nova_state', path = (uid: string, id: string) => `${uid}/next/${C.key!.slice(0, 8).replace(/\W/g, '-')}/${encodeURIComponent(id)}`, FN = '/functions/v1/remind'
type Ses = { at: string; rt: string; exp: number; uid: string; email: string }
export let C: { ses: Ses | null; rev: number; up: Record<string, number>; last: number; bad: Record<string, 1>; sent?: string; fix?: string; key?: string; k?: Keys; kd?: 1; code?: string; was?: string } = { ses: null, rev: 0, up: {}, last: 0, bad: {} }
let pw = '' /* only held while signing in, never saved */, status = '', syncing = false, again = false, timer: any
const keepC = () => db('state', 'readwrite', s => s.put(JSON.stringify(C), 'cloud')).catch(() => {})
export const loadC = async () => { const k = await db<string>('state', 'readonly', s => s.get('cloud')); if (k) C = { ...C, ...JSON.parse(k) }; mark() }
export class Oops extends Error { status: number; code: string; constructor(s: number, b: any) { super(b?.msg || b?.message || b?.error_description || ''); this.status = s; this.code = b?.error_code || b?.code || b?.error || '' } }
const call = async (p: string, { method = 'GET', body, token, head = {} }: any = {}) => { const raw = body instanceof Blob, r = await fetch(URL0 + p, { method, headers: { apikey: KEY, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...head }, body: raw ? body : body ? JSON.stringify(body) : undefined, cache: 'no-store' }); if (!r.ok) throw new Oops(r.status, await r.json().catch(() => ({}))); return r }
const json = async (p: string, o?: any) => { const t = await (await call(p, o)).text(); return t ? JSON.parse(t) : null }
const session = (j: any): Ses => ({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email })
// one refresh at a time, because each refresh token only works once
let rf: Promise<void> | null = null
const token = async () => { if (!C.ses) throw new Oops(401, {}); if (C.ses.exp - Date.now() > 90000) return C.ses.at; rf ??= (async () => { try { C.ses = session(await json('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: C.ses!.rt } })); await keepC() } catch (e: any) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { C.ses = null; await keepC() } throw e } finally { rf = null } })(); await rf; return C.ses!.at }
/* ---------- putting two copies together ---------- */
export const canon = (x: any): string => Array.isArray(x) ? '[' + x.map(canon).join() + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(x[k])).join() + '}' : JSON.stringify(x ?? null)
const own = ['logs', 'days', 'dead', 'got', 'done', 'snaps', 'cu', 'owner'], cfg = () => canon(Object.fromEntries(Object.entries(S).filter(([k]) => !own.includes(k))))
// what things looked like at the last save, so any change, deletion or undo gets a fresh time by itself
let was: { logs: Map<string, string>; days: Map<string, string>; dead: Record<string, number>; cfg: string } | null = null
const bare = ({ u, ...x }: any) => canon(x)
export const mark = () => { was = { logs: new Map(S.logs.map(l => [l.id, bare(l)])), days: new Map(Object.entries(S.days).map(([d, x]) => [d, bare(x)])), dead: { ...S.dead }, cfg: cfg() } }
export const note = () => { if (!was) return mark(); const now = Date.now(), D: Record<string, number> = { ...was.dead, ...S.dead }, here = new Set(S.logs.map(l => l.id)); was.logs.forEach((_, id) => { if (!here.has(id)) D[id] = now })
  S.logs.forEach(l => { const w = was!.logs.get(l.id); if (w === undefined) { if (D[l.id]) l.u = now } else if (w !== bare(l)) l.u = now; delete D[l.id] }); S.dead = D
  Object.entries(S.days).forEach(([d, x]) => { if (was!.days.get(d) !== bare(x)) x.u = now }); was.days.forEach((_, d) => { if (!S.days[d]) S.days[d] = { u: now } }); if (cfg() !== was.cfg) S.cu = now; mark() }
export const merge = (a: State, b: State): State => { const win = (b.cu || 0) > (a.cu || 0) ? b : a, o = win === b ? a : b, out: State = { ...fresh(), ...win }, dead = { ...a.dead }; Object.entries(b.dead || {}).forEach(([k, t]) => dead[k] = Math.max(dead[k] || 0, t))
  const L = new Map(); [...a.logs, ...b.logs].forEach(l => { const h = L.get(l.id); if (!h || (l.u || 0) > (h.u || 0)) L.set(l.id, l) }); const bids = new Set(); out.logs = [...L.values()].filter(l => !(dead[l.id] >= (l.u || 0))).sort((x, y) => (x.c || 0) - (y.c || 0)).filter(l => !l.bid || !bids.has(l.bid) && bids.add(l.bid)); out.logs.forEach(l => delete dead[l.id]); out.dead = dead
  out.days = { ...a.days }; Object.entries(b.days || {}).forEach(([d, x]) => { if (!out.days[d] || (x.u || 0) > (out.days[d].u || 0)) out.days[d] = x })
  out.got = { ...Object.fromEntries(Object.entries({ ...o.got, ...win.got }).filter(([k]) => k.endsWith('-end'))), ...Object.fromEntries(out.logs.filter(l => l.bid).map(l => [l.bid, l.d])) }; out.done = { ...o.done, ...win.done }; out.snaps = { ...o.snaps, ...win.snaps }; out.base = win.base || o.base; out.start = a.start < b.start ? a.start : b.start; out.cu = Math.max(a.cu || 0, b.cu || 0); out.owner = a.owner || b.owner; return out }
/* ---------- keeping in step ---------- */
export const soon = (ms = 3500) => { if (C.ses) { clearTimeout(timer); timer = setTimeout(sync, ms) } }
const say = (t: string) => { status = t; bump() }
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000), d = new Date(t); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : d.toDateString() === new Date().toDateString() ? `today at ${d.toTimeString().slice(0, 5)}` : `${d.getDate()} ${mname(iso(d))}` }
export const accLine = () => !C.ses ? 'Only saved on this phone' : status || (C.last ? `Saved online ${ago(C.last)}` : 'Saving online')
export const ask = { whose: (_: 'swap' | 'join') => {}, old: () => {}, code: () => {}, unlock: () => {} }
const keyOf = (b = C.key!) => crypto.subtle.importKey('raw', un64(b), 'AES-GCM', true, ['encrypt', 'decrypt']), rawOf = async (k: CryptoKey) => b64(new Uint8Array(await crypto.subtle.exportKey('raw', k)))
// open what's online, with the key on this phone or the password just typed in. Nothing if neither fits
const openRow = async (d: Locked): Promise<State | null> => { const tryKey = async (k: CryptoKey) => { try { return await openText(k, d.d) as State } catch { return null } }; let x = C.key ? await tryKey(await keyOf()) : null; if (!x && pw) { const k = await byPass(d.k, pw); if (k && (x = await tryKey(k))) C.key = await rawOf(k) } if (x && !C.kd) C.k = d.k; return x }
let sealed: Locked | null = null
const hash = (s: string) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0 } return s.length + '-' + a + '-' + b }
const upload = async (uid: string, used = usedMedia()) => { for (const id of used) { if (C.up[id] || C.bad[id]) continue; const m = await db('media', 'readonly', s => s.get(id)); if (!m) continue; say('Saving online'); try { await call(`/storage/v1/object/nova/${path(uid, id)}`, { method: 'POST', body: new Blob([await sealFile(await keyOf(), m)]), token: await token(), head: { 'Content-Type': 'application/octet-stream', 'cache-control': 'max-age=31536000' } }) } catch (e: any) { if ([413, 415].includes(e.status) || /too large|mime|exceeded/i.test(e.message)) { C.bad[id] = 1; continue } if (e.status !== 409 && !/exists|duplicate/i.test(e.message + e.code)) throw e } C.up[id] = 1; keepC() } }
export const sync = async () => { if (!C.ses) return; if (syncing) { again = true; return } syncing = true; again = false; clearTimeout(timer); const uid = C.ses.uid
  try { for (let go = 0; go < 5; go++) { const t = await token(), q = `/rest/v1/${ROW}?user_id=eq.${uid}`; let row = (await json(q + '&select=rev', { token: t }))[0], far: State | null = null
      if (!C.key && !pw && !row) { C.ses = null; say(''); return }
      if (!C.key && row) C.rev = 0
      if (row && (row.rev !== C.rev || S.owner !== uid)) { row = (await json(q + '&select=rev,data', { token: t }))[0]; if (row) { const d = row.data as Locked; if (d.v > S.v) { say('Close Nova and open it again to update it'); return } far = await openRow(d); if (!far) { sealed = d; say('Waiting for your recovery code'); ask.unlock(); return } } }
      if (S.owner !== uid) { const need: any = S.owner ? 'swap' : C.was === uid ? '' : far && S.logs.length && far.logs?.length ? 'join' : ''; if (need) { say('Waiting for your answer'); ask.whose(need); return } /* first time here: the account's goals win, unless the account is still blank */ if (far && far.goals?.length) S.cu = 0; else if (far) far.cu = 0; S.owner = uid; mark() }
      if (far) { note(); const m = merge(S, { ...fresh(), ...far }); if (canon(m) !== canon(S)) { setState(m); mark() } else write() }
      const fresh1 = !C.key; if (fresh1) { const k = await newKey(), c = newCode(); C.k = await makeKeys(k, pw, c); C.key = await rawOf(k); C.code = c; C.up = {} }
      await upload(uid)
      if (C.ses?.uid !== uid) return; note(); const data = JSON.parse(JSON.stringify(S)); let got: any
      if (row && !far && !C.kd && C.sent === hash(canon(data))) { C.rev = row.rev; C.last = Date.now(); say(''); break }
      const out: Locked = { v: data.v, x: 1, k: C.k!, d: await sealText(await keyOf(), data) }
      if (row) got = await json(`${q}&rev=eq.${row.rev}&select=rev`, { method: 'PATCH', body: { data: out }, token: await token(), head: { Prefer: 'return=representation' } })
      else try { got = await json(`/rest/v1/${ROW}?select=rev`, { method: 'POST', body: { data: out }, token: await token(), head: { Prefer: 'return=representation' } }) } catch (e: any) { if (e.status !== 409) throw e; got = [] }
      if (!got?.length) { if (fresh1) { delete C.key; delete C.k; delete C.code; C.up = {} } continue } delete C.kd; C.rev = got[0].rev; C.sent = hash(canon(data)); C.last = Date.now(); say(Object.keys(C.bad).length ? 'Saved, but one file was too big to go online' : ''); break }
    pw = ''; await keepC(); write(); tidy(uid).catch(() => {}); if (C.code) ask.code() }
  catch (e: any) { say(!C.ses ? '' : !navigator.onLine || !e.status ? 'No internet, so it’s saved on this phone for now' : e.status === 401 || e.status === 403 ? 'Sign in again to keep saving online' : 'Couldn’t save online just now. It’ll try again'); if (C.ses && (e.status >= 500 || e.status === 429)) soon(60000) }
  finally { syncing = false; if (again) soon(800) } }
const grab = async (p: string) => { const r = await call('/storage/v1/object/authenticated/nova/' + p, { token: await token() }), b = await r.blob(); return { buf: await b.arrayBuffer(), type: b.type } }
const getFile = async (id: string) => { if (!C.ses || !C.key || S.owner !== C.ses.uid) return null; const uid = C.ses.uid; let m, up = true; try { m = await openFile(await keyOf(), (await grab(path(uid, id))).buf) } catch (e: any) { if (e.status !== 400 && e.status !== 404) throw e; /* not saved here yet, so it may still be where the first version kept it */ m = await grab(`${uid}/${encodeURIComponent(id)}`); up = false } await db('media', 'readwrite', s => s.put(m, id)); if (up) C.up[id] = 1; else { delete C.up[id]; soon() } return m }
const tidy = async (uid: string) => { const use = usedMedia(), have = new Set(await db<string[]>('media', 'readonly', s => s.getAllKeys())); for (const id of use) if (!have.has(id) && C.ses?.uid === uid) try { await getFile(id) } catch (e: any) { if (!e.status) return }
  const now = Date.now(), old: string[] = []; Object.keys(C.up).forEach(id => { if (use.has(id)) C.up[id] = 1; else if (C.up[id] === 1) C.up[id] = now; else if (now - C.up[id] > 1728e5) old.push(id) }); if (old.length && C.ses?.uid === uid) { await call('/storage/v1/object/nova', { method: 'DELETE', body: { prefixes: old.map(id => path(uid, id)) }, token: await token() }); old.forEach(id => delete C.up[id]) } keepC() }
/* ---------- the first Nova's online copy. It's only ever read, never written to ---------- */
const findOld = async () => { const r = (await json(`/rest/v1/${OLD}?user_id=eq.${C.ses!.uid}&select=data`, { token: await token() }))[0]; return canBring(r?.data) && (r.data.goals?.length || r.data.logs?.length || r.data.dailies?.length) ? r.data : null }
export const hasOld = async () => { try { return !!C.ses && !!await findOld() } catch { return false } }
// pics and recordings come down first. If even one can't be fetched, nothing is brought in, so it's never half there
export const bringOnline = async (tell: (s: string) => void) => { const x = await findOld(); if (!x) throw Error('none'); const ids = [...usedMedia({ ...fresh(), ...x, goals: x.dailies || [], past: [] })], have = new Set(await db<string[]>('media', 'readonly', s => s.getAllKeys())); let miss = 0, i = 0
  for (const id of ids) { i++; if (have.has(id)) continue; tell(`Pic or recording ${i} of ${ids.length}`); try { const m = await grab(`${C.ses!.uid}/${encodeURIComponent(id)}`); await db('media', 'readwrite', s => s.put(m, id)) } catch (e: any) { if (e.status === 400 || e.status === 404) miss++; else throw e } } bringIn(x); soon(300); return miss }
/* ---------- signing in ---------- */
// for someone who pressed the button: waits until it's really done, and says what went wrong if it isn't
export const saveNow = async (): Promise<string> => { const t0 = Date.now(); while (syncing && Date.now() - t0 < 60000) await new Promise(r => setTimeout(r, 120)); const t1 = Date.now(); await sync(); return !C.ses ? 'Sign in again to keep saving online.' : C.last >= t1 ? '' : (status || 'Couldn’t save online just now') + '.' }
export const why = (e: any) => !e.status ? 'No internet. Try again when you’re connected.' : ({ invalid_credentials: 'That email and password don’t match.', email_not_confirmed: 'Tap the link in the email from Supabase first, then sign in here.', user_already_exists: 'That email already has an account. Sign in instead.', email_exists: 'That email already has an account. Sign in instead.', weak_password: 'Pick a longer password, at least 8 characters.', over_email_send_rate_limit: 'Too many emails sent. Wait an hour and try again.', email_address_not_authorized: 'Nova can’t send emails to that address yet.', email_address_invalid: 'That email doesn’t look right.', validation_failed: 'That email doesn’t look right.', same_password: 'That’s already your password.' } as any)[e.code] || (e.status >= 500 && /saving new user|guest/i.test(e.message) ? 'That email isn’t on the guest list for this Nova yet.' : e.status === 429 ? 'Too many tries. Wait a minute.' : 'That didn’t work. Try again in a minute.')
const entered = async (j: any, p: string) => { pw = p; C = { ses: session(j), rev: 0, up: {}, last: 0, bad: {}, was: C.was }; await keepC(); status = ''; bump(); await sync(); if (S.owner === C.ses?.uid && !S.goals.length && !S.logs.length && await hasOld()) ask.old() }
export const signIn = async (email: string, password: string) => entered(await json('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }), password)
export const signUp = async (email: string, password: string): Promise<'in' | 'mail' | 'taken'> => { const j = await json('/auth/v1/signup?redirect_to=' + encodeURIComponent(HOME), { method: 'POST', body: { email, password } }); if (j.access_token) { await entered(j, password); return 'in' } return j.identities && !j.identities.length ? 'taken' : 'mail' }
export const forgot = (email: string) => call('/auth/v1/recover?redirect_to=' + encodeURIComponent(HOME), { method: 'POST', body: { email } })
export const newPassword = async (password: string) => { await call('/auth/v1/user', { method: 'PUT', body: { password }, token: C.fix }); delete C.fix }
// a new password for someone who's signed in. The copy online is locked again with the new one
export const changePassword = async (p: string) => { await call('/auth/v1/user', { method: 'PUT', body: { password: p }, token: await token() }); C.k = await withPass(await keyOf(), C.k!, p); C.kd = 1; await keepC(); await sync() }
export const newRecovery = async () => { const c = newCode(); C.k = await withCode(await keyOf(), C.k!, c); C.kd = 1; C.code = c; await keepC(); await sync() }
export const wasHere = (uid: string) => { C.was = uid; keepC() }
export const codeSaved = () => { delete C.code; keepC(); bump() }
// signed in, but the password has changed since this copy was locked
export const unlock = async (c: string) => { const k = sealed && await byCode(sealed.k, c); if (!k) return false; C.key = await rawOf(k); C.k = pw ? await withPass(k, sealed!.k, pw) : sealed!.k; if (pw) C.kd = 1; sealed = null; await keepC(); await sync(); return true }
// no code either: what's online can't be opened by anyone, so put what's on this phone there instead
export const startOver = async () => { if (!pw || !C.ses) return signOut(); const uid = C.ses.uid, k = await newKey(), c = newCode(); C.k = await makeKeys(k, pw, c); C.key = await rawOf(k); C.up = {}; C.kd = 1; const r = (await json(`/rest/v1/${ROW}?user_id=eq.${uid}&select=rev`, { token: await token() }))[0]; if (!S.owner) { S.owner = uid; mark() } C.rev = r?.rev || 0; C.code = c; sealed = null; await keepC(); await write(); bump(); await sync() }
// the account, everything in it and its files. What's on this phone stays
export const wipe = async () => { await call(FN, { method: 'POST', body: { op: 'gone' }, token: await token() }); C = { ses: null, rev: 0, up: {}, last: 0, bad: {} }; status = ''; S.owner = ''; mark(); await keepC(); await write(); bump() }
export const post = (body: any, live = false) => fetch(URL0 + FN, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: live }), pushKey = async () => (await (await fetch(URL0 + FN, { headers: { apikey: KEY } })).json()).key as string
export const signOut = async () => { const t = C.ses?.at; await sync(); pw = ''; sealed = null; C = { ses: null, rev: 0, up: {}, last: 0, bad: {} }; status = ''; await keepC(); bump(); if (t) call('/auth/v1/logout?scope=local', { method: 'POST', token: t }).catch(() => {}) }
export const whose = async (v: 'join' | 'far') => { if (v === 'join') S.cu = 0; else empty(); S.owner = C.ses!.uid; C.rev = 0; mark(); await write(); bump(); sync() }
export const fromEmail = (): 'expired' | 'reset' | 'ok' | null => { const h = new URLSearchParams(location.hash.slice(1)); if (!h.get('access_token') && !h.get('error')) return null; history.replaceState(null, '', location.pathname); if (h.get('error')) return 'expired'; if (h.get('type') === 'recovery') { C.fix = h.get('access_token')!; return 'reset' } return 'ok' }
hooks.changed = () => { note(); soon() }; hooks.fetch = getFile
