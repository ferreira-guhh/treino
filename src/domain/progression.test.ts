import { describe, expect, it } from 'vitest'
import type { ProgressionRule, WorkoutSet } from '../db/schema'
import { SEED_EXERCISES } from '../db/seed'
import { defaultRule, suggestNext } from './progression'

const s = (load: number, reps: number): WorkoutSet => ({ load, reps, type: 'normal', done: true })
const dupla: ProgressionRule = { type: 'dupla', repMin: 8, repMax: 12, step: 2.5 }
const linear: ProgressionRule = { type: 'linear', reps: 5, step: 5 }
const ex = (id: string) => SEED_EXERCISES.find(e => e.id === id)!

describe('suggestNext', () => {
  it('sem histórico usa carga 0 e reps mínimas', () => {
    expect(suggestNext(dupla, 'carga', [])).toEqual({ load: 0, reps: 8, deltaLoad: 0 })
  })
  it('dupla: bateu o topo em todas → +carga e volta ao mínimo', () => {
    expect(suggestNext(dupla, 'carga', [[s(40, 12), s(40, 12), s(40, 12)]])).toEqual({ load: 42.5, reps: 8, deltaLoad: 2.5 })
  })
  it('dupla: não bateu → mesma carga, menor reps + 1', () => {
    expect(suggestNext(dupla, 'carga', [[s(40, 12), s(40, 10), s(40, 9)]])).toEqual({ load: 40, reps: 10, deltaLoad: 0 })
  })
  it('linear: bateu as reps → +step', () => {
    expect(suggestNext(linear, 'carga', [[s(100, 5), s(100, 5), s(100, 5)]])).toEqual({ load: 105, reps: 5, deltaLoad: 5 })
  })
  it('linear: 3 sessões falhadas → deload de 10%', () => {
    const f = [s(100, 5), s(100, 3)]
    expect(suggestNext(linear, 'carga', [f, f, f])).toEqual({ load: 90, reps: 5, deltaLoad: -10 })
  })
  it('linear: 2 sessões falhadas → mantém', () => {
    const f = [s(100, 5), s(100, 3)]
    expect(suggestNext(linear, 'carga', [f, f, [s(95, 5)]])).toEqual({ load: 100, reps: 5, deltaLoad: 0 })
  })
  it('corporal: menor reps + step, carga igual', () => {
    expect(suggestNext({ type: 'dupla', repMin: 6, repMax: 12, step: 1 }, 'corporal', [[s(0, 10), s(0, 8)]])).toEqual({ load: 0, reps: 9, deltaLoad: 0 })
  })
  it('tempo: menor segundos + step', () => {
    expect(suggestNext({ type: 'linear', reps: 30, step: 5 }, 'tempo', [[s(0, 30), s(0, 35)]])).toEqual({ load: 0, reps: 35, deltaLoad: 0 })
  })
})

describe('defaultRule', () => {
  it('supino → dupla 8–12 step 2.5', () => {
    expect(defaultRule(ex('supino-reto'))).toEqual({ type: 'dupla', repMin: 8, repMax: 12, step: 2.5 })
  })
  it('agachamento → step 5', () => {
    expect(defaultRule(ex('agachamento'))).toMatchObject({ step: 5 })
  })
  it('flexão → dupla 6–12 step 1; prancha → linear 30 step 5', () => {
    expect(defaultRule(ex('flexao'))).toEqual({ type: 'dupla', repMin: 6, repMax: 12, step: 1 })
    expect(defaultRule(ex('prancha'))).toEqual({ type: 'linear', reps: 30, step: 5 })
  })
})
