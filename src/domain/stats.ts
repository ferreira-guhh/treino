import type { Exercise, MuscleGroup, Run, Workout, WorkoutSet } from '../db/schema'

export interface Point { date: string; value: number }

const DAY = 86_400_000
const valid = (s: WorkoutSet) => s.done && s.type !== 'aquecimento'
const finished = (ws: Workout[]) => ws.filter(w => w.finishedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt))

export const e1rm = (load: number, reps: number) => (reps === 1 ? load : load * (1 + reps / 30))

/** 'YYYY-MM-DD' no fuso local. */
export function localDay(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d.length === 10 ? `${d}T00:00` : d) : d
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

function setsOf(w: Workout, exerciseId: string) {
  return w.exercises.filter(e => e.exerciseId === exerciseId).flatMap(e => e.sets.filter(valid))
}

export function exerciseSeries(workouts: Workout[], ex: Exercise): Point[] {
  const out: Point[] = []
  for (const w of finished(workouts)) {
    const sets = setsOf(w, ex.id)
    if (!sets.length) continue
    const value = ex.kind === 'carga' ? Math.max(...sets.map(s => e1rm(s.load, s.reps))) : Math.max(...sets.map(s => s.reps))
    out.push({ date: w.startedAt, value })
  }
  return out
}

export function personalRecords(workouts: Workout[], ex: Exercise): { maxLoad?: Point; maxE1rm?: Point; maxReps?: Point } {
  const best = (f: (s: WorkoutSet) => number): Point | undefined => {
    let p: Point | undefined
    for (const w of finished(workouts)) for (const s of setsOf(w, ex.id)) if (!p || f(s) > p.value) p = { date: w.startedAt, value: f(s) }
    return p
  }
  if (ex.kind !== 'carga') return { maxReps: best(s => s.reps) }
  return { maxLoad: best(s => s.load), maxE1rm: best(s => e1rm(s.load, s.reps)), maxReps: best(s => s.reps) }
}

export function weeklySetsByGroup(workouts: Workout[], exercises: Exercise[], week: Date): Partial<Record<MuscleGroup, number>> {
  const from = weekStart(week).getTime(), to = from + 7 * DAY
  const group = new Map(exercises.map(e => [e.id, e.group]))
  const out: Partial<Record<MuscleGroup, number>> = {}
  for (const w of finished(workouts)) {
    const t = new Date(w.startedAt).getTime()
    if (t < from || t >= to) continue
    for (const e of w.exercises) {
      const g = group.get(e.exerciseId)
      const n = e.sets.filter(valid).length
      if (g && n) out[g] = (out[g] ?? 0) + n
    }
  }
  return out
}

export function trainingDays(workouts: Workout[], runs: Run[]): string[] {
  const days = new Set([...finished(workouts).map(w => localDay(w.startedAt)), ...runs.map(r => localDay(r.date))])
  return [...days].sort()
}

export function weekStreak(days: string[], today: Date): number {
  const weeks = new Set(days.map(d => weekStart(new Date(`${d}T00:00`)).getTime()))
  const cur = weekStart(today)
  if (!weeks.has(cur.getTime())) cur.setDate(cur.getDate() - 7) // semana atual ainda sem treino não quebra a sequência
  let n = 0
  while (weeks.has(cur.getTime())) { n++; cur.setDate(cur.getDate() - 7) }
  return n
}

export const paceSecPerKm = (distanceKm: number, durationSec: number) => durationSec / distanceKm

export function weeklyRunKm(runs: Run[], weeks: number, today: Date): { week: string; km: number }[] {
  const start = weekStart(today)
  return Array.from({ length: weeks }, (_, i) => {
    const from = new Date(start); from.setDate(from.getDate() - 7 * (weeks - 1 - i))
    const to = new Date(from); to.setDate(to.getDate() + 7)
    const km = runs.filter(r => { const t = new Date(`${localDay(r.date)}T00:00`); return t >= from && t < to }).reduce((a, r) => a + r.distanceKm, 0)
    return { week: localDay(from), km }
  })
}

/** Regressão linear sobre as últimas 8 semanas; null com menos de 4 pontos. */
export function projection(points: Point[], weeksAhead = 8): Point[] | null {
  if (!points.length) return null
  const lastT = new Date(points.at(-1)!.date).getTime()
  const recent = points.filter(p => lastT - new Date(p.date).getTime() <= 56 * DAY)
  if (recent.length < 4) return null
  const xs = recent.map(p => (new Date(p.date).getTime() - lastT) / DAY), ys = recent.map(p => p.value)
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0)
  const slope = den ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den : 0
  const at = (x: number) => my + slope * (x - mx)
  return Array.from({ length: weeksAhead + 1 }, (_, k) => ({ date: new Date(lastT + k * 7 * DAY).toISOString(), value: at(k * 7) }))
}
