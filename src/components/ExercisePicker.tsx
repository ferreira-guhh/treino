import { useState } from 'react'
import { useExercises } from '../db/hooks'
import type { Exercise } from '../db/schema'
import { GROUP_LABEL } from '../labels'

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function ExercisePicker({ onPick, onClose }: { onPick: (e: Exercise) => void; onClose: () => void }) {
  const all = useExercises()
  const [q, setQ] = useState('')
  const list = all.filter(e => norm(e.name).includes(norm(q)))
  return (
    <div className="card stack">
      <div className="row">
        <input autoFocus placeholder="Buscar exercício" value={q} onChange={e => setQ(e.target.value)} style={{ flex: 1 }} />
        <button onClick={onClose}>Fechar</button>
      </div>
      <ul className="plain" style={{ maxHeight: 320, overflow: 'auto' }}>
        {list.map(e => (
          <li key={e.id} className="row" style={{ justifyContent: 'space-between' }}>
            <button style={{ flex: 1, textAlign: 'left', border: 'none' }} onClick={() => onPick(e)}>{e.name}</button>
            <span className="muted">{GROUP_LABEL[e.group]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
