import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ExercisePicker from '../components/ExercisePicker'
import { useExercises } from '../db/hooks'
import { db, newId, type ProgressionRule, type Template, type TemplateExercise } from '../db/schema'
import { parseNum } from '../domain/num'
import { defaultRule } from '../domain/progression'

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  return (
    <label style={{ width: 80 }}>{label}
      <input inputMode="decimal" value={text} onChange={e => { setText(e.target.value); const n = parseNum(e.target.value); if (n !== null && n >= 0) onChange(n) }} />
    </label>
  )
}

export default function TemplateEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const exercises = useExercises()
  const [t, setT] = useState<Template | null>(null)
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    if (id === 'nova') setT({ id: newId(), name: '', exercises: [], updatedAt: '' })
    else db.templates.get(id!).then(x => setT(x ?? null))
  }, [id])

  if (!t) return <p className="muted">Carregando…</p>
  const name = (exId: string) => exercises.find(e => e.id === exId)?.name ?? exId
  const setEx = (i: number, patch: Partial<TemplateExercise>) =>
    setT({ ...t, exercises: t.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) })
  const setRule = (i: number, patch: Partial<ProgressionRule>) => setEx(i, { rule: { ...t.exercises[i].rule, ...patch } as ProgressionRule })
  const move = (i: number, d: number) => {
    const list = [...t.exercises]; const j = i + d
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    setT({ ...t, exercises: list })
  }

  async function save() {
    await db.templates.put({ ...t!, name: t!.name.trim(), updatedAt: new Date().toISOString() })
    nav('/fichas')
  }

  async function remove() {
    if (confirm('Excluir esta ficha? Treinos já feitos continuam no histórico.')) { await db.templates.delete(t!.id); nav('/fichas') }
  }

  return (
    <>
      <h1>{id === 'nova' ? 'Nova ficha' : 'Editar ficha'}</h1>
      <label>Nome da ficha<input value={t.name} onChange={e => setT({ ...t, name: e.target.value })} placeholder="Ex.: A — Peito e tríceps" /></label>
      {t.exercises.map((e, i) => (
        <div key={i} className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>{name(e.exerciseId)}</strong>
            <div className="row">
              <button aria-label="Subir" onClick={() => move(i, -1)}>↑</button>
              <button aria-label="Descer" onClick={() => move(i, 1)}>↓</button>
              <button className="danger" aria-label={`Remover ${name(e.exerciseId)}`} onClick={() => setT({ ...t, exercises: t.exercises.filter((_, j) => j !== i) })}>✕</button>
            </div>
          </div>
          <div className="row">
            <NumField label="Séries" value={e.sets} onChange={n => setEx(i, { sets: Math.max(1, Math.round(n)) })} />
            <NumField label="Descanso (s)" value={e.restSec} onChange={n => setEx(i, { restSec: n })} />
            <label>Progressão
              <select value={e.rule.type} onChange={ev => setEx(i, {
                rule: ev.target.value === 'dupla'
                  ? { type: 'dupla', repMin: 8, repMax: 12, step: e.rule.step }
                  : { type: 'linear', reps: 5, step: e.rule.step },
              })}>
                <option value="dupla">Dupla (faixa)</option>
                <option value="linear">Linear</option>
              </select>
            </label>
          </div>
          <div className="row">
            {e.rule.type === 'dupla' ? (
              <>
                <NumField label="Reps mín." value={e.rule.repMin} onChange={n => setRule(i, { repMin: n })} />
                <NumField label="Reps máx." value={e.rule.repMax} onChange={n => setRule(i, { repMax: n })} />
              </>
            ) : (
              <NumField label="Reps" value={e.rule.reps} onChange={n => setRule(i, { reps: n })} />
            )}
            <NumField label="Passo" value={e.rule.step} onChange={n => setRule(i, { step: n })} />
          </div>
        </div>
      ))}
      {picking ? (
        <ExercisePicker onClose={() => setPicking(false)} onPick={ex => {
          setT({ ...t, exercises: [...t.exercises, { exerciseId: ex.id, sets: 3, rule: defaultRule(ex), restSec: ex.defaultRestSec }] })
          setPicking(false)
        }} />
      ) : (
        <button onClick={() => setPicking(true)} style={{ width: '100%', margin: '12px 0' }}>Adicionar exercício</button>
      )}
      <div className="row">
        <button className="primary" onClick={save} disabled={!t.name.trim() || !t.exercises.length}>Salvar</button>
        <button onClick={() => nav('/fichas')}>Cancelar</button>
        {id !== 'nova' && <button className="danger" onClick={remove}>Excluir ficha</button>}
      </div>
    </>
  )
}
