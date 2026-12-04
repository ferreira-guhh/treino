import { db, newId, type Template, type Workout, type WorkoutSet } from '../db/schema'
import { suggestNext } from './progression'

/** Sessões anteriores do exercício (mais recente primeiro) para progressão: sem aquecimento nem drop. */
export function exerciseHistory(workouts: Workout[], exerciseId: string, limit = 3): WorkoutSet[][] {
  return workouts
    .filter(w => w.finishedAt)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map(w => w.exercises.filter(e => e.exerciseId === exerciseId).flatMap(e => e.sets.filter(s => s.done && s.type !== 'aquecimento' && s.type !== 'drop')))
    .filter(sets => sets.length > 0)
    .slice(0, limit)
}

export async function activeWorkout(): Promise<Workout | undefined> {
  return db.workouts.filter(w => !w.finishedAt).first()
}

export async function startWorkout(templateId: string): Promise<string> {
  const active = await activeWorkout()
  if (active) return active.id
  const t = await db.templates.get(templateId)
  if (!t) throw new Error('Ficha não encontrada')
  const [all, exercises] = await Promise.all([db.workouts.toArray(), db.exercises.toArray()])
  const w: Workout = {
    id: newId(),
    templateId,
    startedAt: new Date().toISOString(),
    exercises: t.exercises.map(te => {
      const kind = exercises.find(e => e.id === te.exerciseId)?.kind ?? 'carga'
      const sug = suggestNext(te.rule, kind, exerciseHistory(all, te.exerciseId))
      return {
        exerciseId: te.exerciseId, rule: te.rule, restSec: te.restSec,
        sets: Array.from({ length: te.sets }, () => ({ load: sug.load, reps: sug.reps, type: 'normal' as const, done: false, suggested: sug })),
      }
    }),
  }
  await db.workouts.add(w)
  return w.id
}

const shape = (ids: { exerciseId: string; n: number }[]) => ids.map(x => `${x.exerciseId}:${x.n}`).join('|')

export function diffFromTemplate(w: Workout, t: Template): boolean {
  return shape(w.exercises.map(e => ({ exerciseId: e.exerciseId, n: e.sets.length })))
    !== shape(t.exercises.map(e => ({ exerciseId: e.exerciseId, n: e.sets })))
}

export function templateFromWorkout(w: Workout, t: Template): Template {
  return {
    ...t,
    updatedAt: new Date().toISOString(),
    exercises: w.exercises.map(we => {
      const old = t.exercises.find(te => te.exerciseId === we.exerciseId)
      return { exerciseId: we.exerciseId, sets: we.sets.length, restSec: we.restSec, rule: old?.rule ?? we.rule! }
    }),
  }
}
