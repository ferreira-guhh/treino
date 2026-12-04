import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db, newId, type RunType } from '../db/schema'
import { fmtTime, parseNum } from '../domain/num'
import { localDay, paceSecPerKm } from '../domain/stats'
import { RUN_LABEL } from '../labels'

export default function RunForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const [f, setF] = useState({ date: localDay(new Date()), km: '', h: '', m: '', s: '', type: 'leve' as RunType, note: '' })

  useEffect(() => {
    if (!id) return
    db.runs.get(id).then(r => {
      if (!r) return
      const t = r.durationSec
      setF({ date: r.date, km: String(r.distanceKm).replace('.', ','), h: String(Math.floor(t / 3600) || ''), m: String(Math.floor((t % 3600) / 60)), s: String(t % 60), type: r.type, note: r.note ?? '' })
    })
  }, [id])

  const km = parseNum(f.km) ?? 0
  const dur = (parseNum(f.h) ?? 0) * 3600 + (parseNum(f.m) ?? 0) * 60 + (parseNum(f.s) ?? 0)
  const valid = km > 0 && dur > 0 && Boolean(f.date)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function save() {
    await db.runs.put({ id: id ?? newId(), date: f.date, distanceKm: km, durationSec: dur, type: f.type, note: f.note.trim() || undefined })
    nav('/historico')
  }
  async function remove() {
    if (confirm('Excluir esta corrida?')) { await db.runs.delete(id!); nav('/historico') }
  }

  return (
    <>
      <h1>{id ? 'Editar corrida' : 'Registrar corrida'}</h1>
      <div className="stack">
        <label>Data<input type="date" value={f.date} onChange={set('date')} /></label>
        <label>Distância (km)<input inputMode="decimal" value={f.km} onChange={set('km')} placeholder="5,0" /></label>
        <div className="row">
          <label style={{ width: 80 }}>Horas<input inputMode="numeric" value={f.h} onChange={set('h')} /></label>
          <label style={{ width: 80 }}>Minutos<input inputMode="numeric" value={f.m} onChange={set('m')} /></label>
          <label style={{ width: 80 }}>Segundos<input inputMode="numeric" value={f.s} onChange={set('s')} /></label>
        </div>
        <p aria-live="polite">Pace: <strong>{valid ? `${fmtTime(paceSecPerKm(km, dur))} /km` : '—'}</strong></p>
        <label>Tipo
          <select value={f.type} onChange={set('type')}>
            {(Object.keys(RUN_LABEL) as RunType[]).map(t => <option key={t} value={t}>{RUN_LABEL[t]}</option>)}
          </select>
        </label>
        <label>Nota<textarea value={f.note} onChange={set('note')} rows={2} /></label>
        <div className="row">
          <button className="primary" onClick={save} disabled={!valid}>Salvar</button>
          <button onClick={() => nav(-1)}>Cancelar</button>
          {id && <button className="danger" onClick={remove}>Excluir</button>}
        </div>
      </div>
    </>
  )
}
