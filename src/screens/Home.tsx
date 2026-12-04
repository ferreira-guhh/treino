import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../db/schema'
import { fmt, fmtTime } from '../domain/num'
import { localDay, paceSecPerKm, trainingDays, weekStart, weeklySetsByGroup } from '../domain/stats'
import { startWorkout } from '../domain/workout'

const WEEK = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

export default function Home() {
  const nav = useNavigate()
  const [choosing, setChoosing] = useState(false)
  const data = useLiveQuery(async () => {
    const [workouts, runs, templates, exercises] = await Promise.all([db.workouts.toArray(), db.runs.toArray(), db.templates.toArray(), db.exercises.toArray()])
    return { workouts, runs, templates, exercises }
  }, [])
  if (!data) return null

  const active = data.workouts.find(w => !w.finishedAt)
  const done = data.workouts.filter(w => w.finishedAt)
  const tName = new Map(data.templates.map(t => [t.id, t.name]))
  const lastW = [...done].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]
  const lastR = [...data.runs].sort((a, b) => b.date.localeCompare(a.date))[0]
  const lastIsRun = lastR && (!lastW || new Date(`${lastR.date}T23:59`) > new Date(lastW.startedAt))

  const mon = weekStart(new Date())
  const days = new Set(trainingDays(done, data.runs))
  const weekDays = WEEK.map((_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return localDay(d) })
  const sets = Object.values(weeklySetsByGroup(done, data.exercises, new Date())).reduce((a, n) => a + (n ?? 0), 0)

  return (
    <>
      <h1>Treino</h1>
      {active && (
        <Link to={`/treino/${active.id}`} className="card" style={{ display: 'block', borderColor: 'var(--accent)', textDecoration: 'none' }}>
          <strong>Continuar treino</strong>
          <div className="muted">{tName.get(active.templateId ?? '') ?? 'Treino'} · começou {new Date(active.startedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
        </Link>
      )}
      <div className="row" style={{ marginBottom: 12 }}>
        {!active && <button className="primary" style={{ flex: 1 }} onClick={() => setChoosing(!choosing)}>Treinar ficha</button>}
        <button style={{ flex: 1 }} onClick={() => nav('/corrida')}>Registrar corrida</button>
      </div>
      {choosing && !active && (
        <div className="card stack">
          {!data.templates.length && <p className="muted">Nenhuma ficha. <Link to="/fichas/nova">Criar ficha</Link></p>}
          {data.templates.map(t => (
            <button key={t.id} style={{ width: '100%', textAlign: 'left' }} onClick={async () => nav(`/treino/${await startWorkout(t.id)}`)}>{t.name}</button>
          ))}
        </div>
      )}

      <section className="card">
        <h2>Esta semana</h2>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {weekDays.map((d, i) => (
            <span key={d} aria-label={`${d}${days.has(d) ? ': treinou' : ''}`} style={{ width: 36, height: 36, borderRadius: 99, display: 'grid', placeItems: 'center', background: days.has(d) ? 'var(--accent)' : 'var(--line)', color: days.has(d) ? '#062' : undefined }}>{WEEK[i]}</span>
          ))}
        </div>
        <p className="muted">{sets} séries válidas na semana</p>
      </section>

      {(lastW || lastR) && (
        <section className="card">
          <h2>Último registro</h2>
          {lastIsRun
            ? <Link to={`/corrida/${lastR.id}`}>Corrida · {fmt(lastR.distanceKm)} km · {fmtTime(paceSecPerKm(lastR.distanceKm, lastR.durationSec))} /km</Link>
            : <Link to={`/treino/${lastW.id}`}>{tName.get(lastW.templateId ?? '') ?? 'Treino'} · {new Date(lastW.startedAt).toLocaleDateString('pt-BR')}</Link>}
        </section>
      )}
    </>
  )
}
