// Saving. Everything lives on this phone first (IndexedDB): one record for what you've set up and logged, and one per photo or recording.
import { useSyncExternalStore } from 'react'
import { fresh, type State, oldLight } from './model'
import { settle, uuid, type Won } from './badges'
import { bring, canBring } from './migrate'
import { today } from './dates'
const open = (name: string) => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('media') }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
let DB: Promise<IDBDatabase> | null = null
const run = async <T,>(d: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> => new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error) })
export const db = async <T = any,>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> => run(await (DB ??= open('nova-next')), store, mode, fn)
export let S: State = fresh()
let ver = 0, saving: Promise<unknown> = Promise.resolve(); const subs = new Set<() => void>()
export const bump = () => { ver++; subs.forEach(f => f()) }
export const onBump = (f: () => void) => { subs.add(f) }
export const useNova = () => { useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => ver); return S }
export const hooks = { changed: () => {}, won: (_: Won[]) => {}, fail: (_: string) => {}, fetch: async (_: string): Promise<{ buf: ArrayBuffer; type: string } | null> => null }
export const write = () => { const c = JSON.stringify(S); saving = saving.then(() => db('state', 'readwrite', s => s.put(c, 'main'))).catch(() => hooks.fail('That didn’t save. Your phone may be out of space.')); return saving }
// the same, but it says so if it didn't work
export const writeNow = async () => { await saving; await db('state', 'readwrite', s => s.put(JSON.stringify(S), 'main')) }
export const setState = (n: State) => { S = oldLight(n); write(); bump() }
// every change goes through here: make it, see what it finished, save it, redraw
export const act = (fn: (s: State) => void) => { fn(S); const won = settle(S); hooks.changed(); write(); bump(); if (won.length) hooks.won(won) }
export const snap = () => { const j = JSON.stringify(S); return () => { S = JSON.parse(j); hooks.changed(); write(); bump() } }
export const load = async () => { const c = await db<string>('state', 'readonly', s => s.get('main')); S = c ? oldLight({ ...fresh(), ...JSON.parse(c) }) : fresh(); bump() }
/* ---------- pics and recordings, kept as raw bytes because older iPhones are unreliable with anything else ---------- */
const urls = new Map<string, string>()
export const putMedia = async (b: Blob) => { const id = uuid(), buf = await b.arrayBuffer(); await db('media', 'readwrite', s => s.put({ buf, type: b.type }, id)); urls.set(id, URL.createObjectURL(b)); return id }
export const mediaURL = async (id: string) => { if (urls.has(id)) return urls.get(id)!; const m = await db('media', 'readonly', s => s.get(id)) || await hooks.fetch(id).catch(() => null); if (!m) return ''; const u = URL.createObjectURL(new Blob([m.buf], { type: m.type })); urls.set(id, u); return u }
export const haveURL = (id: string) => urls.get(id) || ''
export const usedMedia = (s: State = S) => new Set<string>([...[...s.logs, ...s.drafts].flatMap((l: any) => [l.photo, l.before, l.audio, l.f?.photo, l.f?.before, l.f?.audio]), ...[...s.goals, ...s.past].map(g => g.pic), s.base?.audio].filter(Boolean) as string[])
export const sweep = async () => { const u = usedMedia(), k = await db<string[]>('media', 'readonly', s => s.getAllKeys()); for (const id of k) if (!u.has(id)) await db('media', 'readwrite', s => s.delete(id)) }
/* ---------- a backup file with everything in it ---------- */
const b64 = (buf: ArrayBuffer) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s) }
export const exportAll = async () => { const parts = ['{"nova":4,"state":', JSON.stringify(S), ',"media":{']; let first = true; for (const id of usedMedia()) { const m = await db('media', 'readonly', s => s.get(id)); if (!m) continue; parts.push(`${first ? '' : ','}${JSON.stringify(id)}:{"type":${JSON.stringify(m.type)},"b":"`, b64(m.buf), '"}'); first = false } parts.push('}}'); return new Blob(parts, { type: 'application/json' }) }
export const importAll = async (file: Blob) => { const j = JSON.parse(await file.text()); if (!canBring(j.state)) throw Error('not a Nova file'); for (const [id, m] of Object.entries<any>(j.media || {})) { const bin = atob(m.b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); await db('media', 'readwrite', s => s.put({ buf: a.buffer, type: m.type }, id)) } bringIn(j.state) }
export const bringIn = (x: any) => { const own = S.owner; S = bring(S, x); S.owner = own; S.done.hi = 1; const t0 = new Set(S.logs.map(l => l.id)); settle(S); S.logs.forEach(l => { if (!t0.has(l.id)) l.q = 1 }) /* already earned, so they don't all land on today's timeline */; hooks.changed(); write(); bump() }
/* ---------- the first Nova, if it's on this same phone and browser. It's only ever read ---------- */
export const oldHere = async (): Promise<any> => { try { const l = await indexedDB.databases?.(); if (l && !l.some(d => d.name === 'nova2')) return null; if (!l) return null; const d = await open('nova2'), c = await run<string>(d, 'state', 'readonly', s => s.get('main')); d.close(); const j = c ? JSON.parse(c) : null; return canBring(j) && (j.goals?.length || j.logs?.length || j.dailies?.length) ? j : null } catch { return null } }
// who was signed in there, so they can be asked to sign in again
export const oldLogin = async (): Promise<{ uid: string; email: string } | null> => { try { const d = await open('nova2'), c = await run<string>(d, 'state', 'readonly', s => s.get('cloud')); d.close(); return JSON.parse(c).ses || null } catch { return null } }
export const bringHere = async (x: any) => { const d = await open('nova2'); const keys = await run<string[]>(d, 'media', 'readonly', s => s.getAllKeys()); for (const k of keys) { const m = await run<any>(d, 'media', 'readonly', s => s.get(k)); if (m) await db('media', 'readwrite', s => s.put(m, k)) } d.close(); bringIn(x) }
export const empty = () => { S = { ...fresh(), look: S.look, start: today() } }
