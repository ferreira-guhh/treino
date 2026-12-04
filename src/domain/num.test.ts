import { expect, it } from 'vitest'
import { fmt, fromDisplay, parseNum, toDisplay } from './num'

it('parseNum aceita vírgula e recusa vazio/inválido', () => {
  expect(parseNum('22,5')).toBe(22.5)
  expect(parseNum(' 80 ')).toBe(80)
  expect(parseNum('')).toBeNull()
  expect(parseNum('abc')).toBeNull()
})

it('kg ↔ lb ida e volta', () => {
  expect(toDisplay(100, 'kg')).toBe(100)
  expect(fromDisplay(toDisplay(100, 'lb'), 'lb')).toBeCloseTo(100)
})

it('fmt usa vírgula e 1 casa', () => {
  expect(fmt(22.5)).toBe('22,5')
  expect(fmt(220.462)).toBe('220,5')
  expect(fmt(80)).toBe('80')
})

it('fmtTime formata m:ss e h:mm:ss', async () => {
  const { fmtTime } = await import('./num')
  expect(fmtTime(300)).toBe('5:00')
  expect(fmtTime(3725)).toBe('1:02:05')
})
