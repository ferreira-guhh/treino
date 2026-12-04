import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSettings } from '../db/hooks'
import { db } from '../db/schema'
import { exportAll, importAll } from '../domain/backup'
import { parseNum } from '../domain/num'
import { localDay } from '../domain/stats'

export default function Settings() {
  const s = useSettings()
  const [msg, setMsg] = useState('')

  async function download() {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `treino-backup-${localDay(new Date())}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function upload(file: File | undefined) {
    if (!file || !confirm('Isso substitui todos os dados atuais. Continuar?')) return
    const r = await importAll(await file.text())
    setMsg(r.ok ? 'Backup importado' : r.error)
  }

  return (
    <>
      <h1>Ajustes</h1>
      <div className="stack">
        <label>Unidade de carga
          <select value={s.unit} onChange={e => db.settings.put({ ...s, unit: e.target.value as 'kg' | 'lb' })}>
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </select>
        </label>
        <label>Descanso padrão de exercícios novos (s)
          <input inputMode="numeric" defaultValue={s.defaultRestSec} key={s.defaultRestSec}
            onBlur={e => { const n = parseNum(e.target.value); if (n !== null && n > 0) void db.settings.put({ ...s, defaultRestSec: Math.round(n) }) }} />
        </label>
        <Link className="btn" to="/exercicios">Exercícios</Link>
        <h2>Backup</h2>
        <p className="muted">Os dados ficam só neste aparelho. Exporte de vez em quando para não perder.</p>
        <button onClick={download}>Exportar backup</button>
        <label>Importar backup<input type="file" accept=".json,application/json" onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }} /></label>
        {msg && <p role="status">{msg}</p>}
      </div>
    </>
  )
}
