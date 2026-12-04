import { createContext, useContext, type ReactNode } from 'react'
import { useRestTimer } from './useRestTimer'

type Timer = ReturnType<typeof useRestTimer>
const Ctx = createContext<Timer | null>(null)

/** Timer no topo do app: continua e toca o alarme em qualquer tela. */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  const timer = useRestTimer()
  return (
    <Ctx.Provider value={timer}>
      {children}
      {timer.remainingSec !== null && (
        <div className="restbar" role="timer" aria-live="off">
          <span className="restbar-time">{Math.floor(timer.remainingSec / 60)}:{String(timer.remainingSec % 60).padStart(2, '0')}</span>
          <button onClick={() => timer.add(-15)}>−15s</button>
          <button onClick={() => timer.add(15)}>+15s</button>
          <button onClick={timer.stop}>Pular descanso</button>
        </div>
      )}
    </Ctx.Provider>
  )
}

export function useRest(): Timer {
  const t = useContext(Ctx)
  if (!t) throw new Error('useRest fora do RestTimerProvider')
  return t
}
