import type { Exercise, ExerciseKind, ProgressionRule, WorkoutSet } from '../db/schema'

export interface Suggestion { load: number; reps: number; deltaLoad: number }

const minReps = (sets: WorkoutSet[]) => Math.min(...sets.map(s => s.reps))
const maxLoad = (sets: WorkoutSet[]) => Math.max(...sets.map(s => s.load))
const roundPlate = (kg: number) => Math.round(kg / 2.5) * 2.5

/** history: sessões anteriores do exercício, mais recente primeiro; só séries feitas e não-aquecimento. */
export function suggestNext(rule: ProgressionRule, kind: ExerciseKind, history: WorkoutSet[][]): Suggestion {
  const sessions = history.filter(h => h.length > 0)
  const target = rule.type === 'dupla' ? rule.repMin : rule.reps
  if (sessions.length === 0) return { load: 0, reps: target, deltaLoad: 0 }

  const last = sessions[0]
  const load = maxLoad(last)

  // corporal/tempo: progride em reps/segundos; carga (lastro) fica igual
  if (kind !== 'carga') return { load, reps: minReps(last) + rule.step, deltaLoad: 0 }

  if (rule.type === 'dupla') {
    if (last.every(s => s.reps >= rule.repMax)) return { load: load + rule.step, reps: rule.repMin, deltaLoad: rule.step }
    const reps = Math.min(rule.repMax, Math.max(rule.repMin, minReps(last) + 1))
    return { load, reps, deltaLoad: 0 }
  }

  const failed = (h: WorkoutSet[]) => h.some(s => s.reps < rule.reps)
  if (!failed(last)) return { load: load + rule.step, reps: rule.reps, deltaLoad: rule.step }
  if (sessions.length >= 3 && sessions.slice(0, 3).every(failed)) {
    const deload = roundPlate(load * 0.9)
    return { load: deload, reps: rule.reps, deltaLoad: deload - load }
  }
  return { load, reps: rule.reps, deltaLoad: 0 }
}

export function defaultRule(ex: Exercise): ProgressionRule {
  if (ex.kind === 'tempo') return { type: 'linear', reps: 30, step: 5 }
  if (ex.kind === 'corporal') return { type: 'dupla', repMin: 6, repMax: 12, step: 1 }
  return { type: 'dupla', repMin: 8, repMax: 12, step: ex.lowerBody ? 5 : 2.5 }
}
