// Scrambling what goes online, so nobody can read it there, including whoever runs the server.
// Everything is locked with one random key. That key is itself kept online in two locked copies: one opens with the password, the other with the recovery code.
const te = new TextEncoder(), td = new TextDecoder(), sub = crypto.subtle
export type Keys = { s: string; i: number; p: string; r: string }
export type Locked = { v: number; x: 1; k: Keys; d: string }
type Buf = Uint8Array<ArrayBuffer>
export const b64 = (a: Uint8Array) => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s) }
export const un64 = (s: string): Buf => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
const rnd = (n: number): Buf => crypto.getRandomValues(new Uint8Array(n))
const aes = (raw: Buf, out = false) => sub.importKey('raw', raw, 'AES-GCM', out, ['encrypt', 'decrypt'])
export const newKey = () => aes(rnd(32), true)
export const seal = async (k: CryptoKey, a: Uint8Array): Promise<Buf> => { const iv = rnd(12), c = new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv }, k, a as Buf)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o }
export const unseal = async (k: CryptoKey, a: Uint8Array): Promise<Buf> => new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, k, a.slice(12)))
export const sealText = async (k: CryptoKey, x: unknown) => b64(await seal(k, te.encode(JSON.stringify(x))))
export const openText = async (k: CryptoKey, s: string) => JSON.parse(td.decode(await unseal(k, un64(s))))
const ROUNDS = 600000
const fromPass = async (p: string, s: string, i: number) => aes(new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(s), iterations: i }, await sub.importKey('raw', te.encode(p.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), 256)))
// no 0, 1, I, L, O or U, so a code can't be misread
const ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
export const clean = (c: string) => c.toUpperCase().replace(/[^0-9A-Z]/g, '')
export const newCode = () => { let o = ''; while (o.length < 28) for (const b of rnd(40)) if (b < 240 && o.length < 28) o += ABC[b % 30]; return o.match(/.{4}/g)!.join('-') }
const fromCode = async (c: string, s: string) => aes(new Uint8Array(await sub.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: un64(s), info: te.encode('nova recovery') }, await sub.importKey('raw', te.encode(clean(c)), 'HKDF', false, ['deriveBits']), 256)))
const raw = async (k: CryptoKey) => new Uint8Array(await sub.exportKey('raw', k))
export const makeKeys = async (k: CryptoKey, pass: string, code: string): Promise<Keys> => { const s = b64(rnd(16)), r = await raw(k); return { s, i: ROUNDS, p: b64(await seal(await fromPass(pass, s, ROUNDS), r)), r: b64(await seal(await fromCode(code, s), r)) } }
export const withPass = async (k: CryptoKey, o: Keys, pass: string): Promise<Keys> => ({ ...o, i: ROUNDS, p: b64(await seal(await fromPass(pass, o.s, ROUNDS), await raw(k))) })
export const withCode = async (k: CryptoKey, o: Keys, code: string): Promise<Keys> => ({ ...o, r: b64(await seal(await fromCode(code, o.s), await raw(k))) })
export const byPass = async (o: Keys, pass: string) => { try { return await aes(await unseal(await fromPass(pass, o.s, o.i), un64(o.p)), true) } catch { return null } }
export const byCode = async (o: Keys, code: string) => { try { return await aes(await unseal(await fromCode(code, o.s), un64(o.r)), true) } catch { return null } }
// pics and recordings: what kind of file it is gets locked up with it
export const sealFile = async (k: CryptoKey, m: { buf: ArrayBuffer; type: string }) => { const t = te.encode(m.type || 'image/jpeg').slice(0, 255), a = new Uint8Array(1 + t.length + m.buf.byteLength); a[0] = t.length; a.set(t, 1); a.set(new Uint8Array(m.buf), 1 + t.length); return seal(k, a) }
export const openFile = async (k: CryptoKey, b: ArrayBuffer) => { const a = await unseal(k, new Uint8Array(b)), n = a[0]; return { type: td.decode(a.slice(1, 1 + n)), buf: a.slice(1 + n).buffer as ArrayBuffer } }
