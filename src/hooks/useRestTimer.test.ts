import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useRestTimer } from './useRestTimer'

const vibrate = vi.fn()
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-03T10:00:00'))
  sessionStorage.clear()
  vibrate.mockClear()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
})
afterEach(() => vi.useRealTimers())

it('conta o tempo restante', () => {
  const { result } = renderHook(() => useRestTimer())
  act(() => result.current.start(90))
  act(() => { vi.advanceTimersByTime(30_000) })
  expect(result.current.remainingSec).toBe(60)
})

it('±15s ajusta e passar do zero termina', () => {
  const { result } = renderHook(() => useRestTimer())
  act(() => result.current.start(90))
  act(() => result.current.add(15))
  expect(result.current.remainingSec).toBe(105)
  act(() => result.current.add(-200))
  expect(result.current.remainingSec).toBeNull()
  expect(vibrate).toHaveBeenCalledTimes(1)
})

it('em segundo plano, ao voltar mostra que já terminou', () => {
  const { result } = renderHook(() => useRestTimer())
  act(() => result.current.start(90))
  vi.setSystemTime(new Date('2026-12-03T10:01:40'))
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(result.current.remainingSec).toBeNull()
  expect(vibrate).toHaveBeenCalledTimes(1)
})

it('sobrevive a um reload (sessionStorage)', () => {
  const a = renderHook(() => useRestTimer())
  act(() => a.result.current.start(90))
  a.unmount()
  vi.setSystemTime(new Date('2026-12-03T10:00:10'))
  const b = renderHook(() => useRestTimer())
  expect(b.result.current.remainingSec).toBe(80)
})
