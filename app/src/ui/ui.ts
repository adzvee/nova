// What's open right now: which page, what's on top of it, and the message at the bottom.
import { act, bump, hooks, S, snap } from '../lib/store'
import type { Won } from '../lib/badges'
import type { Goal } from '../lib/model'
export type Layer = { k: 'log'; id: string; draft?: string; edit?: string; d?: string } | { k: 'gold'; draft?: string; edit?: string } | { k: 'add'; at: 'week' | 'month' | 'any' | 'limit'; text?: string } | { k: 'limits' } | { k: 'dailies' } | { k: 'daily'; id?: string; sh?: 'am' | 'day' | 'pm'; text?: string } | { k: 'ask' } | { k: 'goal'; id: string } | { k: 'edit'; id: string } | { k: 'held'; id: string } | { k: 'open'; id: string } | { k: 'badge'; id: string } | { k: 'goals' } | { k: 'colours'; first?: 1 } | { k: 'light' } | { k: 'day'; d: string } | { k: 'base'; redo?: boolean } | { k: 'account'; email?: string } | { k: 'moved'; email?: string } | { k: 'bring' } | { k: 'whose'; why: 'swap' | 'join' } | { k: 'pass' } | { k: 'mail'; email: string } | { k: 'settings' } | { k: 'notif' } | { k: 'remind'; g?: string; id?: string } | { k: 'home' } | { k: 'want' } | { k: 'privacy' } | { k: 'code' } | { k: 'unlock' } | { k: 'change' } | { k: 'keep' } | { k: 'info'; title: string; text: string } | { k: 'close'; m: string }
type Toast = { text: string; act?: () => void; label?: string; key: number }
export const ui = { tab: 'home' as 'home' | 'time' | 'badge' | 'more', hp: 0, layers: [] as Layer[], party: [] as Won[], toast: null as Toast | null, pop: '', go: 0, here: false }
let tt: any
export const open = (l: Layer, replace = false) => { ui.toast = null; if (replace) ui.layers.pop(); ui.layers = [...ui.layers, l]; bump() }
export const back = () => { ui.layers = ui.layers.slice(0, -1); bump() }
export const close = () => { ui.layers = []; bump() }
export const toast = (text: string, fn?: () => void, label = 'Undo') => { clearTimeout(tt); ui.toast = { text, act: fn, label, key: Date.now() }; bump(); tt = setTimeout(() => { ui.toast = null; bump() }, 5200) }
export const tab = (t: typeof ui.tab) => { ui.tab = t; ui.layers = []; ui.toast = null; bump() }
export const page = (n: number) => { ui.tab = 'home'; ui.hp = n; ui.go++; bump() }
// change something, and offer to undo it
export const change = (fn: () => void, text: string) => { const u = snap(); act(fn); toast(text, u) }
export const addGoal = (g: Goal) => act(s => { s.goals.push(g); s.done.hi = 1 })
hooks.won = w => { ui.party = [...ui.party, ...w]; bump() }; hooks.fail = t => toast(t)
;(window as any).__nova = { get S() { return S }, ui }
