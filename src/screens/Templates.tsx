import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/schema'

export default function Templates() {
  const templates = useLiveQuery(() => db.templates.toArray(), []) ?? []
  return (
    <>
      <h1>Fichas</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <Link to="/fichas/nova"><button className="primary">Nova ficha</button></Link>
        <Link to="/exercicios"><button>Exercícios</button></Link>
        <Link to="/ajustes"><button>Ajustes</button></Link>
      </div>
      {!templates.length && <p className="muted">Nenhuma ficha ainda. Crie a primeira (ex.: A, B, C).</p>}
      {templates.map(t => (
        <div key={t.id} className="card row" style={{ justifyContent: 'space-between' }}>
          <div><strong>{t.name}</strong><div className="muted">{t.exercises.length} exercícios</div></div>
          <Link to={`/fichas/${t.id}`}><button>Editar</button></Link>
        </div>
      ))}
    </>
  )
}
