// What Nova knows about units: which ones are the same kind of thing, and how each one behaves.
// total: the phone or book shows a running total for the day, so a later number replaces the earlier one instead of adding to it.
// level: it goes up and down, so only the latest number counts.
export type Unit = { id: string; words: string[]; fam?: 'time' | 'dist' | 'mass' | 'vol'; size?: number; total?: boolean; level?: boolean; money?: boolean; thing?: string }
const U = (id: string, words: string, x: Partial<Unit> = {}): Unit => ({ id, words: words.split('|'), ...x })
export const UNITS: Unit[] = [
  U('steps', 'steps|step|footsteps|footstep|setps|stesp|stpes|stps', { total: true }), U('pages', 'pages|page|pgs|pg'), U('books', 'books|book|novels|novel', { thing: 'book' }),
  U('min', 'minutes|minute|mins|min', { fam: 'time', size: 1 }), U('hours', 'hours|hour|hrs|hr', { fam: 'time', size: 60 }),
  U('km', 'kilometres|kilometre|kilometers|kilometer|kms|km|k', { fam: 'dist', size: 1000 }), U('miles', 'miles|mile|mi', { fam: 'dist', size: 1609.344 }), U('m', 'metres|metre|meters|meter', { fam: 'dist', size: 1 }),
  U('kg', 'kilograms|kilogram|kilos|kilo|kgs|kg', { fam: 'mass', size: 1, level: true }), U('lb', 'pounds|pound|lbs|lb', { fam: 'mass', size: .45359237, level: true }), U('stone', 'stones|stone', { fam: 'mass', size: 6.35029318, level: true }),
  U('g', 'grams|gram|grammes|gms|gm|g'), U('calories', 'calories|calorie|kcals|kcal|cals|cal'),
  U('ml', 'millilitres|milliliters|ml', { fam: 'vol', size: 1 }), U('L', 'litres|litre|liters|liter|l', { fam: 'vol', size: 1000 }),
  U('₦', '₦|naira', { money: true }), U('$', '$|dollars|dollar|bucks', { money: true }), U('£', '£|quid', { money: true }), U('€', '€|euros|euro', { money: true }),
  U('followers', 'followers|follower', { level: true }), U('subscribers', 'subscribers|subscriber', { level: true }),
]
export const unitOf = (w: string) => { const q = w.trim().toLowerCase(); return UNITS.find(u => u.words.includes(q) || u.id.toLowerCase() === q) }
export const kin = (u: string) => { const a = unitOf(u); return a?.fam ? UNITS.filter(x => x.fam === a.fam) : [] }
export const convert = (n: number, from: string, to: string) => { const a = unitOf(from), b = unitOf(to); return a?.fam && a.fam === b?.fam ? n * a.size! / b!.size! : n }
export const fmt = (n: number) => (+n.toFixed(Math.abs(n) < 100 ? 2 : Math.abs(n) < 1000 ? 1 : 0)).toLocaleString('en')
export const isMoney = (u?: string) => !!u && /^[^\p{L}\p{N}\s%]{1,3}$/u.test(u)
const ONE: Record<string, string> = { steps: 'step', pages: 'page', books: 'book', hours: 'hour', miles: 'mile', followers: 'follower', subscribers: 'subscriber', times: 'time' }
export const unitName = (u: string, n: number) => u === 'min' ? (n === 1 ? 'minute' : 'minutes') : n === 1 ? ONE[u] || (/[^s]s$/.test(u) && u.length > 3 && !unitOf(u) ? u.replace(/s$/, '') : u) : u
export const withU = (n: number, u?: string) => !u ? fmt(n) : isMoney(u) ? (n < 0 ? '-' : '') + u + fmt(Math.abs(n)) : `${fmt(n)} ${unitName(u, n)}`
// what someone types into a number box: 12,500 or 12.5 or 12,5 or 20k
export const readNum = (s: string): number | null => { let q = s.trim().toLowerCase().replace(/[^\d.,km]/g, ''); const k = /k$/.test(q) ? 1000 : /m$/.test(q) ? 1e6 : 1; q = q.replace(/[km]/g, ''); if (!/\d/.test(q)) return null; q = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(q) ? q.replace(/,/g, '') : /^\d{1,3}(\.\d{3}){2,}$/.test(q) ? q.replace(/\./g, '') : q.replace(',', '.'); const n = parseFloat(q); return isNaN(n) ? null : Math.min(1e10, n * k) }
