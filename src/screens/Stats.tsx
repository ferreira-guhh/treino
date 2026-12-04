import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { useSettings } from '../db/hooks'
import { db, type MuscleGroup } from '../db/schema'
import { fmt, fmtTime, toDisplay } from '../domain/num'
import { exerciseSeries, localDay, paceSecPerKm, personalRecords, projection, trainingDays, weekStart, weekStreak, weeklyRunKm, weeklySetsByGroup, type Point } from '../domain/stats'
import { GROUP_LABEL } from '../labels'

const W = () => Math.min(window.innerWidth - 32, 608)
const shortDate = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const empty = <p className="muted">Ainda sem dados</p>
const axis = { stroke: '#9a9a9f', fontSize: 12 }

/** Junta série real e projeção num só array para o gráfico. */
function chartData(real: Point[], proj: Point[] | null, conv: (v: number) => number) {
  const rows: { t: number; real?: number; proj?: number }[] = real.map(p => ({ t: new Date(p.date).getTime(), real: conv(p.value) }))
  if (proj) {
    rows[rows.length - 1].proj = rows[rows.length - 1].real
    for (const p of proj.slice(1)) rows.push({ t: new Date(p.date).getTime(), proj: conv(p.value) })
  }
  return rows
}

function TrendChart({ data, reversed, format }: { data: ReturnType<typeof chartData>; reversed?: boolean; format: (v: number) => string }) {
  return (
    <LineChart width={W()} height={220} data={data} margin={{ left: 0, right: 8, top: 8 }}>
      <CartesianGrid stroke="#2c2c2e" />
      <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={shortDate} {...axis} />
      <YAxis reversed={reversed} domain={['auto', 'auto']} tickFormatter={format} width={48} {...axis} />
      <Tooltip labelFormatter={v => shortDate(Number(v))} formatter={v => format(Number(v))} contentStyle={{ background: '#1c1c1e', border: '1px solid #2c2c2e' }} />
      <Line dataKey="real" name="Real" stroke="#4ade80" strokeWidth={2} dot connectNulls isAnimationActive={false} />
      <Line dataKey="proj" name="Projeção" stroke="#4ade80" strokeDasharray="5 5" dot={false} connectNulls isAnimationActive={false} />
    </LineChart>
  )
}

export default function Stats() {
  const { unit } = useSettings()
  const data = useLiveQuery(async () => {
    const [workouts, runs, exercises] = await Promise.all([db.workouts.toArray(), db.runs.toArray(), db.exercises.toArray()])
    return { workouts: workouts.filter(w => w.finishedAt), runs: runs.sort((a, b) => a.date.localeCompare(b.date)), exercises }
  }, [])
  const [exId, setExId] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  if (!data) return null

  const { workouts, runs, exercises } = data
  const used = exercises.filter(e => workouts.some(w => w.exercises.some(x => x.exerciseId === e.id && x.sets.some(s => s.done && s.type !== 'aquecimento'))))
  const ex = used.find(e => e.id === exId) ?? used[0]
  const series = ex ? exerciseSeries(workouts, ex) : []
  const proj = projection(series)
  const isLoad = ex?.kind === 'carga'
  const conv = (v: number) => (isLoad ? toDisplay(v, unit) : v)
  const pr = ex ? personalRecords(workouts, ex) : {}

  const week = weekStart(new Date()); week.setDate(week.getDate() + 7 * weekOffset)
  const vol = Object.entries(weeklySetsByGroup(workouts, exercises, week)).map(([g, n]) => ({ g: GROUP_LABEL[g as MuscleGroup], n }))

  const days = trainingDays(workouts, runs)
  const monthPrefix = localDay(new Date()).slice(0, 7)
  const streak = weekStreak(days, new Date())

  const km = weeklyRunKm(runs, 8, new Date()).map(x => ({ ...x, label: x.week.slice(8, 10) + '/' + x.week.slice(5, 7) }))
  const paces: Point[] = runs.map(r => ({ date: `${r.date}T12:00`, value: paceSecPerKm(r.distanceKm, r.durationSec) }))
  const paceProj = projection(paces)

  return (
    <>
      <h1>Estatísticas</h1>

      <section className="card">
        <h2>Evolução por exercício</h2>
        {!ex ? empty : (
          <>
            <select aria-label="Exercício" value={ex.id} onChange={e => setExId(e.target.value)} style={{ width: '100%', marginBottom: 8 }}>
              {used.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <p className="muted">{isLoad ? `1RM estimado (${unit})` : ex.kind === 'tempo' ? 'Maior tempo (s)' : 'Máximo de reps'}</p>
            <TrendChart data={chartData(series, proj, conv)} format={v => fmt(v)} />
            {proj && <p data-testid="projecao" className="muted">Projeção em 8 semanas: ~{fmt(conv(proj.at(-1)!.value))}{isLoad ? ` ${unit}` : ''} (tracejado)</p>}
            <div className="row muted">
              {pr.maxLoad && <span>Maior carga: <strong>{fmt(toDisplay(pr.maxLoad.value, unit))} {unit}</strong></span>}
              {pr.maxE1rm && <span>Melhor 1RM: <strong>{fmt(toDisplay(pr.maxE1rm.value, unit))} {unit}</strong></span>}
              {pr.maxReps && <span>Recorde de {ex.kind === 'tempo' ? 'tempo' : 'reps'}: <strong>{pr.maxReps.value}</strong></span>}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>Séries por grupo</h2>
          <div className="row">
            <button aria-label="Semana anterior" onClick={() => setWeekOffset(weekOffset - 1)}>←</button>
            <span className="muted">{weekOffset === 0 ? 'Esta semana' : `Semana de ${shortDate(week.getTime())}`}</span>
            <button aria-label="Próxima semana" disabled={weekOffset >= 0} onClick={() => setWeekOffset(weekOffset + 1)}>→</button>
          </div>
        </div>
        {!vol.length ? empty : (
          <BarChart width={W()} height={Math.max(120, vol.length * 32)} data={vol} layout="vertical" margin={{ left: 8, right: 16 }}>
            <XAxis type="number" allowDecimals={false} {...axis} />
            <YAxis type="category" dataKey="g" width={90} {...axis} />
            <Bar dataKey="n" name="Séries" fill="#4ade80" isAnimationActive={false} label={{ position: 'right', fill: '#f2f2f2', fontSize: 12 }} />
          </BarChart>
        )}
      </section>

      <section className="card">
        <h2>Constância</h2>
        {!days.length ? empty : (
          <p><strong>{streak}</strong> {streak === 1 ? 'semana seguida' : 'semanas seguidas'} · <strong>{days.filter(d => d.startsWith(monthPrefix)).length}</strong> dias treinados este mês</p>
        )}
      </section>

      <section className="card">
        <h2>Corrida</h2>
        {!runs.length ? empty : (
          <>
            <p className="muted">Km por semana</p>
            <BarChart width={W()} height={180} data={km} margin={{ left: 0, right: 8 }}>
              <XAxis dataKey="label" {...axis} />
              <YAxis width={40} {...axis} />
              <Tooltip formatter={v => `${fmt(Number(v))} km`} contentStyle={{ background: '#1c1c1e', border: '1px solid #2c2c2e' }} />
              <Bar dataKey="km" fill="#4ade80" isAnimationActive={false} />
            </BarChart>
            <p className="muted">Pace (min/km) — menor é melhor</p>
            <TrendChart data={chartData(paces, paceProj, v => v)} reversed format={fmtTime} />
          </>
        )}
      </section>
    </>
  )
}
