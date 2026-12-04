import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSettings } from '../db/hooks'
import { db } from '../db/schema'
import { fmt, fmtTime, toDisplay } from '../domain/num'
import { localDay, paceSecPerKm, trainingDays } from '../domain/stats'
import { RUN_LABEL } from '../labels'

const dateLabel = (d: string) => new Date(d.length === 10 ? `${d}T00:00` : d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })

function MonthCalendar({ days }: { days: Set<string> }) {
  const [ref, setRef] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const first = (ref.getDay() + 6) % 7
  const n = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate()
  const shift = (k: number) => setRef(new Date(ref.getFullYear(), ref.getMonth() + k, 1))
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button aria-label="Mês anterior" onClick={() => shift(-1)}>←</button>
        <strong>{ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
        <button aria-label="Próximo mês" onClick={() => shift(1)}>→</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 8, textAlign: 'center' }}>
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <span key={i} className="muted">{d}</span>)}
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: n }, (_, i) => {
          const day = localDay(new Date(ref.getFullYear(), ref.getMonth(), i + 1))
          const on = days.has(day)
          return <span key={day} aria-label={on ? `${i + 1}: treinou` : undefined} style={{ padding: '6px 0', borderRadius: 8, background: on ? 'var(--accent)' : 'transparent', color: on ? '#062' : undefined }}>{i + 1}</span>
        })}
      </div>
    </div>
  )
}

export default function History() {
  const { unit } = useSettings()
  const data = useLiveQuery(async () => {
    const [workouts, runs, templates] = await Promise.all([db.workouts.toArray(), db.runs.toArray(), db.templates.toArray()])
    return { workouts: workouts.filter(w => w.finishedAt), runs, templates }
  }, [])
  if (!data) return null
  const tName = new Map(data.templates.map(t => [t.id, t.name]))
  const items = [
    ...data.workouts.map(w => {
      const sets = w.exercises.flatMap(e => e.sets.filter(s => s.done && s.type !== 'aquecimento'))
      const vol = sets.reduce((a, s) => a + s.load * s.reps, 0)
      return { key: w.id, when: w.startedAt, to: `/treino/${w.id}`, title: tName.get(w.templateId ?? '') ?? 'Treino', detail: `${sets.length} séries · ${fmt(toDisplay(vol, unit))} ${unit}` }
    }),
    ...data.runs.map(r => ({ key: r.id, when: `${r.date}T23:59`, to: `/corrida/${r.id}`, title: `Corrida · ${RUN_LABEL[r.type]}`, detail: `${fmt(r.distanceKm)} km · ${fmtTime(paceSecPerKm(r.distanceKm, r.durationSec))} /km` })),
  ].sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())

  return (
    <>
      <h1>Histórico</h1>
      <MonthCalendar days={new Set(trainingDays(data.workouts, data.runs))} />
      {!items.length && <p className="muted">Nada registrado ainda.</p>}
      <ul className="plain">
        {items.map(it => (
          <li key={it.key} className="card">
            <Link to={it.to} style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>
              <div className="muted">{dateLabel(it.when)}</div>
              <strong>{it.title}</strong>
              <div className="muted">{it.detail}</div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
