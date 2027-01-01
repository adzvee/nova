import { expect, it } from 'vitest'
import { guess } from './art.js'
it('picks the drawing from what it is, not how long it takes', () => { expect(guess('Walk 20 minutes')).toBe(guess('Walk')); expect(guess('Read for 1 hour')).toBe(guess('Read')); expect(guess('Walk')).not.toBe('candle') })
