import { useCallback, useEffect, useRef, useState } from 'react'

const KEY = 'restEndsAt'

function alarm() {
  navigator.vibrate?.([300, 100, 300])
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = 880
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.3)
    osc.onended = () => void ctx.close()
  } catch { /* sem Web Audio: fica só a vibração */ }
}

const remaining = (endsAt: number | null) => (endsAt === null ? null : Math.ceil((endsAt - Date.now()) / 1000))

/** Timer guardado como instante de fim (não contador): fica certo com a tela bloqueada e após reload. */
export function useRestTimer() {
  const endsAt = useRef<number | null>(Number(sessionStorage.getItem(KEY)) || null)
  const [remainingSec, setRemaining] = useState<number | null>(() => {
    const r = remaining(endsAt.current)
    return r !== null && r > 0 ? r : null
  })

  const set = (v: number | null) => {
    endsAt.current = v
    if (v === null) sessionStorage.removeItem(KEY)
    else sessionStorage.setItem(KEY, String(v))
  }

  const tick = useCallback(() => {
    const r = remaining(endsAt.current)
    if (r === null) return setRemaining(null)
    if (r <= 0) { set(null); setRemaining(null); alarm(); return }
    setRemaining(r)
  }, [])

  useEffect(() => {
    // fim que passou com o app fechado não toca alarme
    if ((remaining(endsAt.current) ?? 1) <= 0) set(null)
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [tick])

  return {
    remainingSec,
    start: useCallback((sec: number) => { set(Date.now() + sec * 1000); tick() }, [tick]),
    add: useCallback((delta: number) => { if (endsAt.current !== null) { set(endsAt.current + delta * 1000); tick() } }, [tick]),
    stop: useCallback(() => { set(null); setRemaining(null) }, []),
  }
}
