// Turns what someone types into a goal: "Do 70,000 steps a week" becomes 70,000, steps, starting over every week.
// It only asks when the words really don't say, and everything it decided is shown in a sentence that can be tapped and changed.
import { add, DAYS, MON, monthEnd, monday, today, type Every } from './dates'
import { readNum, unitOf, type Unit } from './units'
export type How = 'times' | 'add' | 'level' | 'finish' | 'under' | 'open'
export type Ask = 'often' | 'kind' | 'now' | 'number'
export type Parsed = { how: How; tpl: string; n: number | null; unit: string; every: Every; on?: number[]; by?: string; sh?: 'am' | 'day' | 'pm'; from?: number; delta?: number; size?: { n: number; unit: string }; thing?: string; total?: boolean; ask?: Ask; said?: Every /* the stretch of time they typed, if they typed one */ }
const WORDN: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100 }
const WN = Object.keys(WORDN).filter(w => w.length > 2).join('|'), NUM = `(?:[₦$£€]\\s?)?(?:\\d{1,3}(?:[, ]\\d{3})+|\\d+)(?:[.]\\d+)?\\s?[kKmM]?(?![\\w])|(?:${WN})(?![\\w-])`
const num = (s: string) => WORDN[s.toLowerCase()] ?? readNum(s.replace(/[₦$£€]/g, '').replace(/(\d) (?=\d{3})/g, '$1'))
// words that end a unit: "20 pages of Dune", "3 cakes for the party"
const STOP = new Set('a an per every each of in by on with for and to from at before until till without end this that the so then while during after my x times time day days week weeks month months year years into under over i my me the their her his our your who which'.split(' '))
const monthIdx = (w: string) => { const q = w.toLowerCase(); return q.length < 3 ? -1 : MON.findIndex(m => m.toLowerCase() === q || m.slice(0, 3).toLowerCase() === q || q === 'sept' && m === 'September') }
const dayIdx = (w: string) => DAYS.findIndex(d => { const q = w.toLowerCase().replace(/s$/, ''); return d.toLowerCase() === q || q.length > 2 && d.toLowerCase().startsWith(q) && q.length < 5 })
const M = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', D = 'mon(?:day)?s?|tue(?:s|sday)?s?|wed(?:nesday)?s?|thu(?:r|rs|rsday)?s?|fri(?:day)?s?|sat(?:urday)?s?|sun(?:day)?s?'
export const readDate = (s: string, now = today()): string | null => {
  const q = s.toLowerCase().trim().replace(/^the /, ''), y = +now.slice(0, 4), fix = (m: number, d: number, yr?: number) => { let r = `${yr || y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (!yr && r < now) r = `${y + 1}${r.slice(4)}`; const e = monthEnd(r.slice(0, 7) + '-01'); return r > e ? e : r }
  let m = q.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (m) return q
  m = q.match(/^end of (?:the |this )?(week|month|year)$/); if (m) return m[1] === 'week' ? add(monday(now), 6) : m[1] === 'month' ? monthEnd(now) : `${y}-12-31`
  m = q.match(new RegExp(`^end of (${M})$`)); if (m) { const i = monthIdx(m[1]), e = monthEnd(`${y}-${String(i + 1).padStart(2, '0')}-01`); return e < now ? monthEnd(`${y + 1}-${String(i + 1).padStart(2, '0')}-01`) : e }
  m = q.match(new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${M})(?:,? (\\d{4}))?$`)); if (m) return fix(monthIdx(m[2]), +m[1], +m[3] || undefined)
  m = q.match(new RegExp(`^(${M}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?$`)); if (m) return fix(monthIdx(m[1]), +m[2], +m[3] || undefined)
  m = q.match(/^(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}))?$/); if (m && +m[2] <= 12) return fix(+m[2] - 1, +m[1], +m[3] || undefined)
  m = q.match(new RegExp(`^(${M})(?: (\\d{4}))?$`)); if (m) return fix(monthIdx(m[1]), 1, +m[2] || undefined)
  if (/^christmas$/.test(q)) return fix(11, 25); if (/^new year(?:'s|’s)?(?: day| eve)?$/.test(q)) return `${y}-12-31`; if (q === 'tomorrow') return add(now, 1); if (/^20\d\d$/.test(q)) return `${+q - 1}-12-31`
  m = q.match(new RegExp(`^(?:next |this )?(${D})$`)); if (m) { const i = dayIdx(m[1]); for (let k = 1; k <= 7; k++) { const x = add(now, k); if ((new Date(x + 'T12:00').getDay() + 6) % 7 === i) return x } }
  return null }
const DATE = `(?:the )?end of (?:the |this )?(?:week|month|year|${M})|\\d{4}-\\d\\d-\\d\\d|\\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:${M})(?:,? \\d{4})?|(?:${M}) \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?|\\d{1,2}[/.]\\d{1,2}(?:[/.]\\d{4})?|(?:${M})(?: \\d{4})?|christmas|new year(?:['’]s)?(?: day| eve)?|tomorrow|20\\d\\d|(?:next |this )?(?:${D})`
// numbers written other ways, put into the one way the rest of this understands: "ten thousand steps", "10.000 steps", "10,000steps", "steps: 10k", "5000-7000 steps"
const BIG: Record<string, number> = { hundred: 100, thousand: 1000, million: 1e6 }, SMALL = Object.keys(WORDN).filter(w => w !== 'hundred').concat('thirteen', 'fourteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'seventy', 'eighty', 'ninety')
const MOREN: Record<string, number> = { thirteen: 13, fourteen: 14, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, seventy: 70, eighty: 80, ninety: 90 }, W1 = `(?:${SMALL.join('|')}|${Object.keys(BIG).join('|')}|\\d[\\d,]*(?:\\.\\d+)?)`
const worded = (s: string) => { let all = 0, part = 0; for (const w of s.toLowerCase().split(/[\s-]+/)) { if (w === 'and') continue; const b = BIG[w]; if (b === 100) part = (part || 1) * 100; else if (b) { all += (part || 1) * b; part = 0 } else part += MOREN[w] ?? WORDN[w] ?? parseFloat(w.replace(/,/g, '')) } return all + part }
const SU = 'steps?|footsteps?|pages?|followers?|subscribers?|calories|kcals?'
const tidy = (t: string) => {
  t = t.replace(new RegExp(`(?<![\\w.,])(${W1}(?:(?:[ -]| and )${W1})+)(?= ([^ ]+))`, 'gi'), (m, _, next) => !/hundred|thousand|million/i.test(m) && !/^(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -][a-z]+$/i.test(m) || /^\s*(?:re-?read|read|finish|watch)\b/i.test(t) && !unitOf(next) ? m : String(worded(m)))
  t = t.replace(new RegExp(`(?<![\\d.,])(\\d{1,3}(?:\\.\\d{3})+)(?= ?(?:${SU}|naira)\\b)`, 'gi'), m => m.replace(/\./g, '')).replace(/([₦]\s?\d{1,3}(?:\.\d{3})+)(?![\d.])/g, m => m.replace(/\./g, '')).replace(/(?<![\d.,])\d{1,3}(?:\.000)+(?![\d.])/g, m => m.replace(/\./g, ''))
  t = t.replace(/(\d)([km])?(steps?|footsteps?|pages?|books?|hours?|minutes?|calories|kcals?|cals?|grams?|naira|litres?|liters?|miles?|glasses|words|times|reps|pushups?|squats)\b/gi, (_, a, k, w) => `${a}${k || ''} ${w}`).replace(/(\d)g\b/g, '$1 g')
  // a range aims for the lower number
  t = t.replace(/(?<!from )(?<![\w.,/-])(\d[\d,]*(?:\.\d+)?)([km]?) ?(?:-|–|—|to) ?(\d[\d,]*(?:\.\d+)?)([km]?)(?= ([a-z]+))/gi, (m, a, k1, b, k2, w) => { const k = k1 || (k2 && parseFloat(a) < 1000 ? k2 : ''), x = readNum(a + k), y = readNum(b + k2); return x != null && y != null && x < y && (unitOf(w) || /s$/i.test(w) && !/^days?$|^as$|^is$/i.test(w)) ? a + k : m })
  // "steps 10000", "step count: 10k", "increase my steps to 10000"
  const N = '(\\d[\\d, ]*(?:\\.\\d+)?[km]?)(?= |$)(?! ?(?:times|x|days?|weeks?|minutes?|mins?|hours?|hrs?|km|miles?|am|pm|st|nd|rd|th)\\b)'
  if (!new RegExp(`\\d[km]? (?:${SU})\\b`, 'i').test(t)) { t = t.replace(new RegExp(`\\b(?:increase|raise|bring|push|up|get|take) (?:my |the )?(?:daily |weekly |monthly )?(${SU})(?: count)?(?: up)? to (?:at least |about |around )?${N}`, 'i'), (m, u, n) => (readNum(n) || 0) >= 100 ? `${/\bdaily\b/i.test(m) ? 'daily ' : ''}get ${n.trim()} ${u} ` : m)
    t = t.replace(new RegExp(`\\b(${SU})(?: (?:count|goal|target|total))? ?(?:[:=–-]|to|of|is|at least|at)? ?${N}`, 'i'), (m, u, n) => (readNum(n) || 0) >= 100 ? `${n.trim()} ${u} ` : m) }
  // working up to something isn't keeping under it
  t = t.replace(/\b(work|build|work my way|build my way|go|increase) up to (?=\d)/i, '$1 up to about ').replace(/\bup to (?=(?:about |around )?\d[\d,]*k? ?(?:steps?|footsteps?)\b)/i, '')
  return t.replace(/ +/g, ' ') }
const LIFT = /\b(bench(?: press)?|squat|deadlift|lift|press|curl|hip thrust)\b/i
export const parse = (raw: string, now = today()): Parsed => {
  let t = ' ' + raw.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '') + ' '
  t = ' ' + tidy(t.trim()).trim() + ' '
  const p: Parsed = { how: 'times', tpl: '', n: null, unit: '', every: null }
  const cut = (re: RegExp, f: (m: RegExpMatchArray) => boolean | void) => { const m = t.match(re); if (!m) return false; if (f(m) === false) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index! + m[0].length); return true }
  let times = 0, max = false
  // 5km, 30min, 3x/week, 8 hours a night
  t = t.replace(/(\d)(kgs?|kms?|mi|mins?|hrs?|lbs?|ml|l|cl)\b/gi, '$1 $2').replace(/(\d)h\b/g, '$1 hours').replace(/\s?\/\s?(day|week|wk|month|year)\b/gi, (_, w) => ' a ' + (w === 'wk' ? 'week' : w)).replace(/\b(?:a|per|each|every) night\b(?= *$)/i, m => /^every|^each/i.test(m) ? m : 'a day')
  if (/\b(run|swim|sprint|row)\b/i.test(t)) t = t.replace(/(\d) ?m\b/g, '$1 metres')
  // half an hour, an hour and a half
  t = t.replace(/\bhalf an hour\b/i, '30 minutes').replace(/\ban hour and a half\b/i, '90 minutes').replace(/\b(?:an|one) hour\b/i, '1 hour').replace(/\ba dozen\b/i, '12')
  // not doing something, or keeping it under a number
  const no = /^\s*(?:no|stop|quit|avoid|don'?t|do not|never|give up|cut out|go without)\b(?! more than)/i.test(t)
  cut(/\b(?:no more than|not more than|at most|a? ?max(?:imum)?(?: of)?|up to|less than|fewer than|under|below|only)(?= (?:[₦$£€]\s?)?(?:\d|one |two |three |four |five |six ))/i, () => { max = true })
  // when it starts over
  cut(/,? (?:every|each|in the|during the) (morning|afternoon|evening|night)s?\b|,? (?:at night|before bed|first thing)\b/i, m => { p.every = 'day'; p.sh = /morning|first/i.test(m[0]) ? 'am' : /afternoon/i.test(m[0]) ? 'day' : 'pm' })
  cut(/,? (?:every|each|on) weekdays?\b/i, () => { p.every = 'day'; p.on = [0, 1, 2, 3, 4] }); cut(/,? (?:every|each|on|at)(?: the)? weekends?\b/i, () => { p.every = 'week'; p.on = [5, 6] })
  cut(new RegExp(`,? (?:every|each|on) ((?:${D})(?:(?:,? and |, ?| & | )(?:${D}))*)(?= )`, 'i'), m => { const d = [...new Set(m[1].split(/,? and |, ?| & | /).map(dayIdx).filter(i => i >= 0))].sort(); if (!d.length || /^ on /i.test(m[0]) && d.length === 1 && !/s$/i.test(m[1]) && !/every|each/i.test(m[0])) return false; p.on = d; p.every = 'week' })
  cut(/,? every other day\b/i, () => { p.every = 'week'; times = 4 })
  cut(/,? (?:every(?: single)?|each|per) (day|week|month|year)\b/i, m => { p.every = m[1].toLowerCase() as Every })
  if (!p.every) cut(/,? (daily|everyday|weekly|monthly|yearly|annually)\b/i, m => { const w = m[1].toLowerCase(); p.every = /dai|every/.test(w) ? 'day' : w[0] === 'w' ? 'week' : w[0] === 'm' ? 'month' : 'year' })
  // "20 pages a day", "a book a month", but not "have a day without spending"
  if (!p.every) cut(new RegExp(`(?<=(?:\\d\\w*|once|twice|times|${WN}|\\ban? )\\b.*) an? (day|week|month|year)(?=\\s*(?:$|[,;]|(?:until|till|by|for|of|in|from|starting|on|at|with|to|before|after|so|and|as)\\b))`, 'i'), m => { p.every = m[1].toLowerCase() as Every })
  // how many times
  cut(new RegExp(`,? (?:at least )?(once|twice|(?:${NUM})\\s?(?:times|x)|\\d+x)(?= )`, 'i'), m => { const w = m[1].toLowerCase(); times = w === 'once' ? 1 : w === 'twice' ? 2 : num(w.replace(/\s?(times|x)$/, '')) || 0; if (w === 'once' && !p.every) { times = 0; return false } })
  // when it ends
  cut(/,? (?:by|before) (?:the )?end of (?:the |this )?(week|month|year)\b|,? this (week|month|year)\b/i, m => { p.by = readDate('end of ' + (m[1] || m[2]), now)! })
  cut(/,? (?:for|over|in|within)(?: the)?(?: next)? (\d+|a|one|two|three|four|six|twelve) (days?|weeks?|months?|years?)\b/i, m => { const k = num(m[1]) || 1, w = m[2][0].toLowerCase(); let d = now; if (w === 'd') d = add(now, k - 1); else if (w === 'w') d = add(now, k * 7 - 1); else { const mm = +now.slice(5, 7) - 1 + k * (w === 'y' ? 12 : 1), ym = `${+now.slice(0, 4) + Math.floor(mm / 12)}-${String(mm % 12 + 1).padStart(2, '0')}`, e = monthEnd(ym + '-01'); d = ym + now.slice(7); if (d > e) d = e } p.by = d })
  cut(new RegExp(`,? (?:by|before|until|till|til) (${DATE})(?= )`, 'i'), m => { const d = readDate(m[1], now); if (!d) return false; p.by = /before/i.test(m[0]) ? add(d, -1) : d })
  cut(new RegExp(`,? in (${M})(?: (20\\d\\d))?(?= )`, 'i'), m => { const d = readDate(m[1] + (m[2] ? ' ' + m[2] : ''), now); if (!d) return false; p.by = monthEnd(d) })
  const name = (s: string) => { s = s.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim().replace(/^(?:i want to|i'd like to|i will|i'll|try to|to)\s+/i, '').replace(/[\s,;]+(?:and|at|by|on|at least|about|around)?$/i, '').trim().replace(/(\w)'(\w)/g, '$1’$2'); return s ? s[0].toUpperCase() + s.slice(1) : '' }
  const done = (x: Partial<Parsed>) => { const r: Parsed = { ...p, ...x, said: p.every || undefined }; r.tpl = name(r.tpl || t); Object.keys(r).forEach(k => (r as any)[k] === undefined && delete (r as any)[k]); return r }
  // from 80 to 79 kg, lose 1 kg, get to 79 kg, 10,000 followers, bench 60 kg: a number that goes up and down
  let m = t.match(new RegExp(`\\bfrom (${NUM}) ?([a-z]+)? to (${NUM}) ?([a-z]+)?`, 'i'))
  if (m) { const a = num(m[1]), b = num(m[3]), u = unitOf(m[4] || m[2] || ''); if (a != null && b != null) return done({ how: 'level', from: a, n: b, unit: u?.id || m[4] || m[2] || '', tpl: t.replace(m[0], ` to {n} `), every: null }) }
  m = t.match(new RegExp(`\\b(lose|drop|shed|gain|put on) (${NUM}) ?(kg|kgs|kilos?|kilograms?|lbs?|pounds?|stones?)\\b`, 'i'))
  if (m) { const k = num(m[2])!, down = !/gain|put on/i.test(m[1]); let by = p.by; if (!by && p.every) by = p.every === 'day' ? undefined : p.every === 'week' ? add(monday(now), 6) : p.every === 'month' ? monthEnd(now) : now.slice(0, 4) + '-12-31'; return done({ how: 'level', n: null, delta: down ? -k : k, unit: unitOf(m[3])!.id, every: null, by, ask: 'now', tpl: t.replace(m[0], ` ${m[1]} {gap} `) }) }
  m = t.match(new RegExp(`\\b(${NUM}) ?(kg|kgs|kilos?|kilograms?|lbs?|stones?|followers?|subscribers?)\\b`, 'i'))
  if (m && !no) { const u = unitOf(m[2])!, k = num(m[1])!; if (!p.every && !times || LIFT.test(t) && !p.every && !times) return done({ how: 'level', n: k, unit: u.id, every: null, ask: 'now', tpl: t.replace(m[0], ' {n} ') }) }
  // a plain amount: money, pages, steps, minutes, or anything they're counting
  let amount: { n: number; u?: Unit; unit: string; at: string } | null = null
  const re = new RegExp(`(?:^|\\s)(${NUM})(?=\\s|$)`, 'gi'); let q: RegExpExecArray | null
  while ((q = re.exec(t)) && !amount) {
    const s = q[1].trim(), cur = s.match(/^[₦$£€]/)?.[0], rest = t.slice(q.index + q[0].length), k = num(s); if (k == null) continue
    if (cur) { amount = { n: k, u: unitOf(cur), unit: cur, at: q[0] }; break }
    const ws = rest.trim().split(' ').filter(Boolean), stuck = s.match(/^(\d+(?:\.\d+)?)\s?k$/i)
    if (stuck && /\b(run|jog|walk|cycle|bike|swim|row|hike)\b/i.test(t) && !unitOf(ws[0] || '') && !/couch to/i.test(t)) { amount = { n: +stuck[1], u: unitOf('km'), unit: 'km', at: q[0] }; break }
    if (stuck && /\b(save|earn|make|raise|spend|pay)\b/i.test(t) && !unitOf(ws[0] || '')) { amount = { n: k, unit: '', at: q[0] }; break }
    const u1 = unitOf(ws[0] || ''), money = /\b(save|earn|make|raise|spend|pay|put)\b/i.test(t) && /^pounds?$/i.test(ws[0] || '')
    if (money) { amount = { n: k, u: unitOf('£'), unit: '£', at: q[0] + ' ' + ws[0] }; break }
    if (u1?.id === 'steps' && /^\s*(?:re-?read|read|watch|see)\b/i.test(t)) continue
    if (u1) { amount = { n: k, u: u1, unit: u1.id, at: q[0] + (rest.match(/^\s*\S+/)?.[0] || '') }; break }
    if (/^days?$/i.test(ws[0] || '') && !/^(trips?|hikes?|outings?)$/i.test(ws[1] || '')) { amount = { n: k, unit: 'days', at: q[0] + (rest.match(/^\s*\S+/)?.[0] || '') }; break }
    const un: string[] = []; if (/^day$/i.test(ws[0] || '') && /^(trips?|hikes?|outings?)$/i.test(ws[1] || '')) un.push(ws.shift() + ' ' + ws.shift()); for (const w of ws) { if (STOP.has(w.toLowerCase().replace(/[,;]/g, '')) || /^{n}/.test(w) || un.length >= 3 || /^\d/.test(w)) break; un.push(w.replace(/[,;]/g, '')); if (/[,;]$/.test(w)) break }
    // a year or a bare number ("Read 1984") isn't a target
    if (!un.length || /^(?:19|20)\d\d$/.test(s) && !max) { if (!un.length && /\b(save|earn|make|raise|spend|pay)\b/i.test(t)) { amount = { n: k, unit: '', at: q[0] }; break } continue }
    if (k === 1) continue
    if (!/s$|people|children|men|women|ups|downs|reps/i.test(un.at(-1)!) && k !== 1 && un.length < 2) continue
    const at = q[0] + rest.slice(0, rest.toLowerCase().indexOf(un.at(-1)!.toLowerCase()) + un.at(-1)!.length); amount = { n: k, unit: un.join(' '), at }; break }
  // "a book a month"
  if (!amount && p.every && p.every !== 'day') { const b = t.match(/\b(an?) (?:new )?(book)\b/i); if (b) amount = { n: 1, u: unitOf(b[2]), unit: unitOf(b[2])?.id || b[2].toLowerCase() + 's', at: '' } }
  // steps, but no number: that's the one thing to ask
  if (!amount && /^(?:(?:get|do|walk|hit|reach|make|track|count|log|record|increase|up|take|more|my|daily|enough|so and so|so many|x|some|in|lots of|a lot of|the|all|number|amount|of|a|goal|certain) )*(?:steps|step count)(?: in| count| goal| up)?$/i.test(t.trim().replace(/ +/g, ' ')) && !/\d/.test(t)) return done({ how: 'add', n: null, unit: 'steps', total: true, ask: 'number', tpl: 'Get {n}' })
  const tp = amount && amount.at ? t.replace(amount.at, ' {n} ') : t
  if (max && amount) return done({ how: 'under', n: amount.n, unit: amount.unit, every: p.every || (p.by ? null : 'week'), tpl: tp, ask: p.every || p.by ? undefined : 'often' })
  if (no) { if (times || amount?.unit === 'days' && p.every) return done({ how: 'times', n: times || amount!.n, unit: amount?.unit === 'days' ? 'days' : '', tpl: amount?.unit === 'days' ? t.replace(amount.at, ' ') : t }); return done({ how: 'under', n: 0, every: p.every || 'day', unit: '' }) }
  if (amount) {
    const { n, unit, u } = amount, thing = u?.thing
    if (amount.unit === 'days') return done({ how: 'times', n, unit: 'days', tpl: t.replace(amount.at, amount.at.trim() ? ` ${amount.at.trim()} ` : ' ') })
    if (times) return done({ how: 'times', n: times, size: { n, unit }, every: p.every || 'week' })
    if (p.on?.length && p.every === 'week') return done({ how: 'times', n: p.on.length, size: { n, unit } })
    const once = !p.every && !p.by && !(u?.money || !unit || thing || /\b(save|earn|raise|pay off|finish|collect|write|complete)\b/i.test(t) || !u && n >= 2 && n < 200 && !/\b(do|run|walk|swim|practi[sc]e|meditate|drink|cycle)\b/i.test(t))
    // "practise piano 30 minutes" reads better with "for" in it
    const tf = u?.fam === 'time' ? tp.replace(/(\S+) +\{n\}(?! of)/, (m, w) => /^(?:for|do|spend|get|have|put|move|of|than|at|a)$/i.test(w) ? m : `${w} for {n}`) : tp
    return done({ how: 'add', n, unit, tpl: amount.at ? tf : t, thing, total: u?.total, ask: once ? 'often' : undefined }) }
  if (times) return done({ how: 'times', n: times, every: p.every || (p.by ? null : 'week') })
  if (p.on?.length && p.every === 'week') return done({ how: 'times', n: p.on.length })
  if (p.every) return done({ how: 'times', n: 1 })
  // no number and no time: is it something to finish, something to grow, or a habit?
  const s = t.trim()
  if (/^(?:be|become|feel|get better|get more|grow|have more|worry|stress|love|trust|believe|improve|enjoy)\b/i.test(s) && !/^get (?:a|an|my)\b/i.test(s)) return done({ how: 'open' })
  if (/^(?:read|re-?read|finish reading|finish (?:a|an|my|another|one) (?:\w+ )?book)\b/i.test(s) && !/^(?:re-?)?read(?: more)?$/i.test(s) && !/\bmore\b/i.test(s)) return done({ how: 'finish', thing: 'book', unit: 'pages' })
  if (p.by || /^(?:finish|complete|write (?!in\b)|build|fix|renew|pass|apply|buy|sell|book|plan|paint|publish|launch|get a|get an|get my|find a|find an|run a|visit|go to|clean out|clear out|declutter|move|start a|set up|sort|organi[sz]e|submit|graduate|make a|couch to)\b/i.test(s)) return done({ how: 'finish' })
  return done({ how: 'times', n: 1, ask: 'kind' }) }
