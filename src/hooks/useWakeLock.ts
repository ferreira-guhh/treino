import { useEffect } from 'react'

/** Mantém a tela acesa enquanto `active`; sem suporte, não faz nada. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    const request = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { lock = l }).catch(() => {})
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => { document.removeEventListener('visibilitychange', request); void lock?.release() }
  }, [active])
}
