import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import { exportAll, importAll } from './backup'

const counts = async () => [await db.exercises.count(), await db.templates.count(), await db.workouts.count(), await db.runs.count()]

beforeEach(async () => {
  await db.delete(); await db.open(); await ensureSeed()
  await db.workouts.add({ id: 'w1', startedAt: '2026-12-01T10:00:00', finishedAt: '2026-12-01T11:00:00', exercises: [{ exerciseId: 'supino-reto', restSec: 90, sets: [{ load: 60, reps: 10, type: 'normal', done: true }] }] })
  await db.runs.add({ id: 'r1', date: '2026-12-02', distanceKm: 5, durationSec: 1500, type: 'leve' })
})

it('exporta e reimporta igual', async () => {
  const b = await exportAll()
  const before = await counts()
  await db.delete(); await db.open()
  expect(await importAll(JSON.stringify(b))).toEqual({ ok: true })
  expect(await counts()).toEqual(before)
  expect(await db.workouts.get('w1')).toEqual(b.workouts[0])
})

it('recusa JSON quebrado sem mexer nos dados', async () => {
  const before = await counts()
  expect((await importAll('{oops')).ok).toBe(false)
  expect(await counts()).toEqual(before)
})

it('recusa outra versão', async () => {
  const b = { ...(await exportAll()), version: 2 }
  expect(await importAll(JSON.stringify(b))).toEqual({ ok: false, error: 'Versão de backup não suportada' })
})

it('recusa arquivo que não é do Treino', async () => {
  expect(await importAll('{"foo":1}')).toEqual({ ok: false, error: 'Arquivo não é um backup do Treino' })
})

it('recusa treino malformado e mantém os dados', async () => {
  const before = await counts()
  const b = { ...(await exportAll()), workouts: [{ id: 1 }] }
  expect((await importAll(JSON.stringify(b))).ok).toBe(false)
  expect(await counts()).toEqual(before)
})
