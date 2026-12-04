import { db, type Exercise, type Run, type Settings, type Template, type Workout } from '../db/schema'

export interface Backup { app: 'treino'; version: 1; exportedAt: string; exercises: Exercise[]; templates: Template[]; workouts: Workout[]; runs: Run[]; settings: Settings[] }

export async function exportAll(): Promise<Backup> {
  const [exercises, templates, workouts, runs, settings] = await Promise.all([
    db.exercises.toArray(), db.templates.toArray(), db.workouts.toArray(), db.runs.toArray(), db.settings.toArray(),
  ])
  return { app: 'treino', version: 1, exportedAt: new Date().toISOString(), exercises, templates, workouts, runs, settings }
}

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x)
const str = (o: Obj, k: string) => typeof o[k] === 'string'
const num = (o: Obj, k: string) => typeof o[k] === 'number' && Number.isFinite(o[k])
const arr = (o: Obj, k: string) => Array.isArray(o[k])

const isSet = (s: unknown) => isObj(s) && num(s, 'load') && num(s, 'reps') && str(s, 'type') && typeof s.done === 'boolean'
const isRule = (r: unknown) => isObj(r) && num(r, 'step') && (r.type === 'dupla' ? num(r, 'repMin') && num(r, 'repMax') : r.type === 'linear' && num(r, 'reps'))
const checks: Record<string, (x: unknown) => boolean> = {
  exercises: e => isObj(e) && str(e, 'id') && str(e, 'name') && str(e, 'group') && str(e, 'kind') && num(e, 'defaultRestSec') && typeof e.custom === 'boolean' && typeof e.lowerBody === 'boolean',
  templates: t => isObj(t) && str(t, 'id') && str(t, 'name') && arr(t, 'exercises') && (t.exercises as unknown[]).every(e => isObj(e) && str(e, 'exerciseId') && num(e, 'sets') && num(e, 'restSec') && isRule(e.rule)),
  workouts: w => isObj(w) && str(w, 'id') && str(w, 'startedAt') && arr(w, 'exercises') && (w.exercises as unknown[]).every(e => isObj(e) && str(e, 'exerciseId') && num(e, 'restSec') && arr(e, 'sets') && (e.sets as unknown[]).every(isSet)),
  runs: r => isObj(r) && str(r, 'id') && str(r, 'date') && num(r, 'distanceKm') && num(r, 'durationSec') && str(r, 'type'),
  settings: s => isObj(s) && s.id === 'app' && (s.unit === 'kg' || s.unit === 'lb') && num(s, 'defaultRestSec'),
}

export async function importAll(raw: string): Promise<{ ok: true } | { ok: false; error: string }> {
  let data: unknown
  try { data = JSON.parse(raw) } catch { return { ok: false, error: 'Arquivo não é um backup do Treino' } }
  if (!isObj(data) || data.app !== 'treino') return { ok: false, error: 'Arquivo não é um backup do Treino' }
  if (data.version !== 1) return { ok: false, error: 'Versão de backup não suportada' }
  for (const [k, ok] of Object.entries(checks)) {
    if (!arr(data, k) || !(data[k] as unknown[]).every(ok)) return { ok: false, error: `Backup corrompido (${k})` }
  }
  const b = data as unknown as Backup
  await db.transaction('rw', [db.exercises, db.templates, db.workouts, db.runs, db.settings], async () => {
    await Promise.all([db.exercises.clear(), db.templates.clear(), db.workouts.clear(), db.runs.clear(), db.settings.clear()])
    await db.exercises.bulkAdd(b.exercises)
    await db.templates.bulkAdd(b.templates)
    await db.workouts.bulkAdd(b.workouts)
    await db.runs.bulkAdd(b.runs)
    await db.settings.bulkAdd(b.settings)
  })
  return { ok: true }
}
