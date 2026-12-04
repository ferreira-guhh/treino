import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../db/schema'
import { startWorkout } from '../domain/workout'

export default function Templates() {
  const nav = useNavigate()
  const templates = useLiveQuery(() => db.templates.toArray(), []) ?? []
  return (
    <>
      <h1>Fichas</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <Link className="btn primary" to="/fichas/nova">Nova ficha</Link>
        <Link className="btn" to="/exercicios">Exercícios</Link>
        <Link className="btn" to="/ajustes">Ajustes</Link>
      </div>
      {!templates.length && <p className="muted">Nenhuma ficha ainda. Crie a primeira (ex.: A, B, C).</p>}
      {templates.map(t => (
        <div key={t.id} className="card row" style={{ justifyContent: 'space-between' }}>
          <div><strong>{t.name}</strong><div className="muted">{t.exercises.length} exercícios</div></div>
          <div className="row">
            <Link className="btn" to={`/fichas/${t.id}`}>Editar</Link>
            <button className="primary" onClick={async () => nav(`/treino/${await startWorkout(t.id)}`)}>Treinar</button>
          </div>
        </div>
      ))}
    </>
  )
}
