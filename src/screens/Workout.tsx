import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ExercisePicker from '../components/ExercisePicker'
import { useExercises, useSettings } from '../db/hooks'
import { db, type Exercise, type SetType, type Workout as W, type WorkoutExercise, type WorkoutSet } from '../db/schema'
import { fmt, fromDisplay, parseNum, toDisplay } from '../domain/num'
import { defaultRule } from '../domain/progression'
import { diffFromTemplate, exerciseHistory, templateFromWorkout } from '../domain/workout'
import { useRestTimer } from '../hooks/useRestTimer'
import { useWakeLock } from '../hooks/useWakeLock'
import { SET_LABEL } from '../labels'

function NumInput({ label, value, onChange, width = 72 }: { label: string; value: number; onChange: (n: number) => void; width?: number }) {
  const [text, setText] = useState(fmt(value))
  useEffect(() => { if (parseNum(text) !== value) setText(fmt(value)) }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input aria-label={label} inputMode="decimal" style={{ width }} value={text}
      onChange={e => { setText(e.target.value); const n = parseNum(e.target.value); if (n !== null && n >= 0) onChange(n) }} />
  )
}

export default function Workout() {
  const { id } = useParams()
  const nav = useNavigate()
  const { unit } = useSettings()
  const exercises = useExercises()
  const all = useLiveQuery(() => db.workouts.toArray(), []) ?? []
  const [w, setW] = useState<W | null | undefined>(undefined)
  const [picker, setPicker] = useState<null | { swap?: number }>(null)

  const timer = useRestTimer()
  useWakeLock(Boolean(w && !w.finishedAt))
  useEffect(() => { db.workouts.get(id!).then(x => setW(x ?? null)) }, [id])

  if (w === undefined) return <p className="muted">Carregando…</p>
  if (w === null) return <p>Treino não encontrado.</p>

  const exById = new Map(exercises.map(e => [e.id, e]))
  const editingPast = Boolean(w.finishedAt)
  const others = all.filter(x => x.id !== w.id && (!editingPast || x.startedAt < w.startedAt))

  // toda mudança é gravada na hora: fechar o app não perde nada
  function update(next: W) { setW(next); void db.workouts.put(next) }
  const setEx = (i: number, patch: Partial<WorkoutExercise>) =>
    update({ ...w!, exercises: w!.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) })
  const setSet = (i: number, k: number, patch: Partial<WorkoutSet>) =>
    setEx(i, { sets: w!.exercises[i].sets.map((s, j) => (j === k ? { ...s, ...patch } : s)) })

  function pick(ex: Exercise) {
    const fresh: WorkoutExercise = { exerciseId: ex.id, rule: defaultRule(ex), restSec: ex.defaultRestSec, sets: [{ load: 0, reps: 0, type: 'normal', done: false }] }
    if (picker?.swap !== undefined) {
      const old = w!.exercises[picker.swap]
      setEx(picker.swap, { ...fresh, sets: old.sets.map(s => ({ ...s, done: false, suggested: undefined })) })
    } else update({ ...w!, exercises: [...w!.exercises, fresh] })
    setPicker(null)
  }

  async function finish() {
    timer.stop()
    if (editingPast) return nav('/historico')
    const done = { ...w!, finishedAt: new Date().toISOString() }
    await db.workouts.put(done)
    const t = done.templateId ? await db.templates.get(done.templateId) : undefined
    if (t && diffFromTemplate(done, t) && confirm('Atualizar ficha com as mudanças?')) await db.templates.put(templateFromWorkout(done, t))
    nav('/')
  }

  async function discard() {
    if (confirm('Descartar este treino? As séries anotadas serão apagadas.')) { await db.workouts.delete(w!.id); nav('/') }
  }

  return (
    <>
      <h1>{editingPast ? 'Editar treino' : 'Treino'}</h1>
      {w.exercises.map((we, i) => {
        const ex = exById.get(we.exerciseId)
        const name = ex?.name ?? we.exerciseId
        const kind = ex?.kind ?? 'carga'
        const last = exerciseHistory(others, we.exerciseId, 1)[0]
        const sug = we.sets[0]?.suggested
        const top = last && [...last].sort((a, b) => b.load - a.load || b.reps - a.reps)[0]
        return (
          <section key={i} className="card stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>{name}</strong>
              {sug && sug.deltaLoad > 0 && <span className="badge">↑ +{fmt(toDisplay(sug.deltaLoad, unit))} {unit}</span>}
              {sug && sug.deltaLoad < 0 && <span className="badge down">↓ {fmt(toDisplay(sug.deltaLoad, unit))} {unit}</span>}
            </div>
            {top && <div className="muted">Última: {kind !== 'tempo' && `${fmt(toDisplay(top.load, unit))} ${unit} × `}{top.reps}{kind === 'tempo' ? ' s' : ''}</div>}
            {we.sets.map((s, k) => (
              <div key={k} className="row" style={{ opacity: s.done ? 0.6 : 1 }}>
                <span className="muted" style={{ width: 18 }}>{k + 1}</span>
                <select aria-label={`Tipo série ${k + 1} de ${name}`} value={s.type} onChange={e => setSet(i, k, { type: e.target.value as SetType })} style={{ width: 92 }}>
                  {(Object.keys(SET_LABEL) as SetType[]).map(t => <option key={t} value={t}>{SET_LABEL[t]}</option>)}
                </select>
                <NumInput label={`Carga série ${k + 1} de ${name}`} value={toDisplay(s.load, unit)} onChange={n => setSet(i, k, { load: fromDisplay(n, unit) })} />
                <span className="muted">{kind === 'carga' ? unit : `+${unit}`}</span>
                <NumInput label={`Reps série ${k + 1} de ${name}`} value={s.reps} width={60} onChange={n => setSet(i, k, { reps: n })} />
                <span className="muted">{kind === 'tempo' ? 'seg' : 'reps'}</span>
                <input type="checkbox" aria-label={`Série ${k + 1} de ${name} feita`} checked={s.done} style={{ width: 28, height: 28 }}
                  onChange={e => { setSet(i, k, { done: e.target.checked }); if (e.target.checked && !editingPast) timer.start(we.restSec) }} />
              </div>
            ))}
            <div className="row">
              <button onClick={() => { const prev = we.sets.at(-1); setEx(i, { sets: [...we.sets, { load: prev?.load ?? 0, reps: prev?.reps ?? 0, type: 'normal', done: false }] }) }}>+ Série</button>
              {we.sets.length > 1 && <button onClick={() => setEx(i, { sets: we.sets.slice(0, -1) })}>− Série</button>}
              <button onClick={() => setPicker({ swap: i })}>Trocar</button>
              <button className="danger" onClick={() => update({ ...w, exercises: w.exercises.filter((_, j) => j !== i) })}>Pular</button>
            </div>
          </section>
        )
      })}
      {picker ? <ExercisePicker onPick={pick} onClose={() => setPicker(null)} />
        : <button style={{ width: '100%', marginBottom: 12 }} onClick={() => setPicker({})}>Adicionar exercício</button>}
      <div className="row">
        <button className="primary" onClick={finish}>{editingPast ? 'Salvar' : 'Finalizar'}</button>
        <button className="danger" onClick={discard}>{editingPast ? 'Excluir treino' : 'Descartar'}</button>
      </div>
      {timer.remainingSec !== null && (
        <div className="restbar" role="timer" aria-live="off">
          <span className="restbar-time">{Math.floor(timer.remainingSec / 60)}:{String(timer.remainingSec % 60).padStart(2, '0')}</span>
          <button onClick={() => timer.add(-15)}>−15s</button>
          <button onClick={() => timer.add(15)}>+15s</button>
          <button onClick={timer.stop}>Pular</button>
        </div>
      )}
    </>
  )
}
