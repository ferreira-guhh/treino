import { describe, expect, it } from 'vitest'
import type { Exercise, Workout, WorkoutSet } from '../db/schema'
import type { Point } from './stats'
import { e1rm, exerciseSeries, paceSecPerKm, projection, weekStart, weekStreak, weeklySetsByGroup } from './stats'
import { SEED_EXERCISES } from '../db/seed'

const supino = SEED_EXERCISES.find(e => e.id === 'supino-reto') as Exercise
const s = (load: number, reps: number, type: WorkoutSet['type'] = 'normal'): WorkoutSet => ({ load, reps, type, done: true })
const w = (date: string, sets: WorkoutSet[], finished = true): Workout => ({
  id: date, startedAt: `${date}T10:00:00`, finishedAt: finished ? `${date}T11:00:00` : undefined,
  exercises: [{ exerciseId: 'supino-reto', restSec: 90, sets }],
})

describe('e1rm', () => {
  it('1 rep = carga; 10 reps ≈ 133.33', () => {
    expect(e1rm(100, 1)).toBe(100)
    expect(e1rm(100, 10)).toBeCloseTo(133.33, 2)
  })
})

describe('exerciseSeries', () => {
  it('ignora aquecimento', () => {
    expect(exerciseSeries([w('2026-11-02', [s(60, 10, 'aquecimento'), s(80, 5)])], supino)[0].value).toBeCloseTo(e1rm(80, 5))
  })
  it('ignora treino sem finishedAt', () => {
    expect(exerciseSeries([w('2026-11-02', [s(80, 5)], false)], supino)).toEqual([])
  })
})

describe('weeklySetsByGroup', () => {
  it('conta normal/drop/falha e ignora aquecimento', () => {
    const wk = w('2026-12-01', [s(40, 10, 'aquecimento'), s(80, 8), s(70, 8, 'drop'), s(80, 6, 'falha')])
    expect(weeklySetsByGroup([wk], SEED_EXERCISES, weekStart(new Date('2026-12-03T10:00')))).toEqual({ peito: 3 })
  })
})

describe('semanas', () => {
  it('weekStart é segunda 00:00 local', () => {
    expect(weekStart(new Date('2026-12-03T10:00'))).toEqual(new Date('2026-11-30T00:00'))
  })
  it('weekStreak conta semanas seguidas', () => {
    const today = new Date('2026-12-03T10:00')
    expect(weekStreak(['2026-12-01', '2026-11-25', '2026-11-17'], today)).toBe(3)
    expect(weekStreak(['2026-12-01', '2026-11-17'], today)).toBe(1)
  })
})

it('paceSecPerKm(5, 1500) = 300', () => expect(paceSecPerKm(5, 1500)).toBe(300))

describe('projection', () => {
  const pts = (vals: number[]): Point[] => vals.map((value, i) => ({ date: new Date(2026, 10, 2 + i * 7).toISOString(), value }))
  it('menos de 4 pontos → null', () => expect(projection(pts([100, 102, 104]))).toBeNull())
  it('tendência linear projetada 8 semanas', () => {
    const p = projection(pts([100, 102, 104, 106]))!
    expect(p.at(-1)!.value).toBeCloseTo(122, 0)
    expect(p[0].value).toBeCloseTo(106, 0)
  })
})
