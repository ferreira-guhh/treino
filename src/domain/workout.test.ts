import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Template } from '../db/schema'
import { ensureSeed } from '../db/seed'
import { activeWorkout, diffFromTemplate, startWorkout, templateFromWorkout } from './workout'

const tpl: Template = { id: 'A', name: 'A', updatedAt: '', exercises: [{ exerciseId: 'supino-reto', sets: 3, restSec: 120, rule: { type: 'dupla', repMin: 8, repMax: 12, step: 2.5 } }] }

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeed(); await db.templates.add(tpl) })

describe('startWorkout', () => {
  it('sem histórico: carga 0 e reps mínimas', async () => {
    const w = (await db.workouts.get(await startWorkout('A')))!
    expect(w.exercises[0].sets).toHaveLength(3)
    expect(w.exercises[0].sets[0]).toMatchObject({ load: 0, reps: 8, done: false, type: 'normal' })
  })

  it('com 3×12 a 40 kg sugere 42,5×8', async () => {
    const set = { load: 40, reps: 12, type: 'normal' as const, done: true }
    await db.workouts.add({ id: 'old', templateId: 'A', startedAt: '2026-11-01T10:00:00', finishedAt: '2026-11-01T11:00:00', exercises: [{ exerciseId: 'supino-reto', restSec: 120, sets: [set, set, set] }] })
    const w = (await db.workouts.get(await startWorkout('A')))!
    expect(w.exercises[0].sets[0]).toMatchObject({ load: 42.5, reps: 8, suggested: { deltaLoad: 2.5 } })
  })

  it('com treino ativo devolve o mesmo id', async () => {
    const a = await startWorkout('A')
    expect(await startWorkout('A')).toBe(a)
    expect(await db.workouts.count()).toBe(1)
    expect((await activeWorkout())!.id).toBe(a)
  })
})

describe('diff com a ficha', () => {
  it('igual → false; exercício a mais → true e entra na ficha com regra padrão', async () => {
    const w = (await db.workouts.get(await startWorkout('A')))!
    expect(diffFromTemplate(w, tpl)).toBe(false)
    w.exercises.push({ exerciseId: 'flexao', restSec: 90, rule: { type: 'dupla', repMin: 6, repMax: 12, step: 1 }, sets: [{ load: 0, reps: 10, type: 'normal', done: true }] })
    expect(diffFromTemplate(w, tpl)).toBe(true)
    const t2 = templateFromWorkout(w, tpl)
    expect(t2.exercises.map(e => e.exerciseId)).toEqual(['supino-reto', 'flexao'])
    expect(t2.exercises[1]).toMatchObject({ sets: 1, rule: { type: 'dupla', repMin: 6 } })
    expect(t2.exercises[0].rule).toEqual(tpl.exercises[0].rule)
  })
})

it('série drop não impede a progressão', async () => {
  const set = { load: 40, reps: 12, type: 'normal' as const, done: true }
  await db.workouts.add({ id: 'old', templateId: 'A', startedAt: '2026-11-01T10:00:00', finishedAt: '2026-11-01T11:00:00', exercises: [{ exerciseId: 'supino-reto', restSec: 120, sets: [set, set, set, { load: 20, reps: 6, type: 'drop', done: true }] }] })
  const w = (await db.workouts.get(await startWorkout('A')))!
  expect(w.exercises[0].sets[0]).toMatchObject({ load: 42.5, reps: 8 })
})
