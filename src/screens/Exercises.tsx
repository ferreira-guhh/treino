import { useState } from 'react'
import { exerciseInUse, useExercises, useSettings } from '../db/hooks'
import { db, MUSCLE_GROUPS, newId, type ExerciseKind, type MuscleGroup } from '../db/schema'
import { parseNum } from '../domain/num'
import { GROUP_LABEL, KIND_LABEL } from '../labels'

export default function Exercises() {
  const all = useExercises()
  const settings = useSettings()
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState<{ name: string; group: MuscleGroup; kind: ExerciseKind; rest: string } | null>(null)

  async function remove(id: string) {
    if (await exerciseInUse(id)) return setMsg('Exercício usado em fichas ou treinos')
    if (confirm('Excluir este exercício?')) await db.exercises.delete(id)
  }

  async function save() {
    if (!form || !form.name.trim()) return
    await db.exercises.add({
      id: newId(), name: form.name.trim(), group: form.group, kind: form.kind, custom: true,
      lowerBody: ['pernas', 'gluteos', 'panturrilha'].includes(form.group),
      defaultRestSec: parseNum(form.rest) ?? settings.defaultRestSec,
    })
    setForm(null)
  }

  const list = all.filter(e => e.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <h1>Exercícios</h1>
      {msg && <p role="alert" className="card" style={{ color: 'var(--warn)' }}>{msg}</p>}
      {form ? (
        <div className="card stack">
          <label>Nome<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>Grupo
            <select value={form.group} onChange={e => setForm({ ...form, group: e.target.value as MuscleGroup })}>
              {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
            </select>
          </label>
          <label>Tipo
            <select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value as ExerciseKind })}>
              {(Object.keys(KIND_LABEL) as ExerciseKind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </label>
          <label>Descanso (s)<input inputMode="numeric" value={form.rest} onChange={e => setForm({ ...form, rest: e.target.value })} /></label>
          <div className="row"><button className="primary" onClick={save} disabled={!form.name.trim()}>Salvar</button><button onClick={() => setForm(null)}>Cancelar</button></div>
        </div>
      ) : (
        <button className="primary" onClick={() => setForm({ name: '', group: 'peito', kind: 'carga', rest: String(settings.defaultRestSec) })}>Novo exercício</button>
      )}
      <input placeholder="Buscar" value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', margin: '12px 0' }} />
      {MUSCLE_GROUPS.map(g => {
        const items = list.filter(e => e.group === g)
        if (!items.length) return null
        return (
          <section key={g}>
            <h2>{GROUP_LABEL[g]}</h2>
            <ul className="plain">
              {items.map(e => (
                <li key={e.id} className="row" style={{ justifyContent: 'space-between', minHeight: 44 }}>
                  <span>{e.name} <span className="muted">· {KIND_LABEL[e.kind]}</span></span>
                  {e.custom && <button className="danger" aria-label={`Excluir ${e.name}`} onClick={() => remove(e.id)}>Excluir</button>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}
