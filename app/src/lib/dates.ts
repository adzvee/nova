// Dates are plain 'YYYY-MM-DD' strings in the phone's own time zone, so a day never shifts when you travel.
export const dt = (d: string) => new Date(d + 'T12:00')
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => iso(new Date())
export const add = (d: string, n: number) => { const x = dt(d); x.setDate(x.getDate() + n); return iso(x) }
export const gap = (a: string, b: string) => Math.round((+dt(b) - +dt(a)) / 864e5)
export const wd = (d: string) => (dt(d).getDay() + 6) % 7 // Monday is 0
export const monday = (d: string) => add(d, -wd(d))
export const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const mname = (d: string) => MON[+d.slice(5, 7) - 1]
export const monthEnd = (d: string) => add(add(d.slice(0, 7) + '-28', 4).slice(0, 7) + '-01', -1)
export const short = (d: string) => `${+d.slice(8)} ${mname(d).slice(0, 3)}`
export const long = (d: string) => `${+d.slice(8)} ${mname(d)}${d.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + d.slice(0, 4)}`
export const range = (w: string) => { const e = add(w, 6); return w.slice(0, 7) === e.slice(0, 7) ? `${mname(w)} ${+w.slice(8)} to ${+e.slice(8)}` : `${mname(w).slice(0, 3)} ${+w.slice(8)} to ${mname(e).slice(0, 3)} ${+e.slice(8)}` }
export type Every = 'day' | 'week' | 'month' | 'year' | null
// the stretch of time a goal is counted over, before it starts again
export const period = (every: Every, d: string): [string, string] => every === 'day' ? [d, d] : every === 'week' ? [monday(d), add(monday(d), 6)] : every === 'month' ? [d.slice(0, 7) + '-01', monthEnd(d)] : every === 'year' ? [d.slice(0, 4) + '-01-01', d.slice(0, 4) + '-12-31'] : ['0000-01-01', '9999-12-31']
