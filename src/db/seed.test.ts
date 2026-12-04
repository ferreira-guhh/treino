import { beforeEach, expect, it } from 'vitest'
import { db } from './schema'
import { ensureSeed } from './seed'

const grupos = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'pernas', 'gluteos', 'abdomen', 'panturrilha', 'antebraco']

beforeEach(async () => { await db.delete(); await db.open() })

it('insere pelo menos 50 exercícios com grupo e tipo', async () => {
  await ensureSeed()
  const all = await db.exercises.toArray()
  expect(all.length).toBeGreaterThanOrEqual(50)
  for (const e of all) expect(grupos).toContain(e.group)
  for (const k of ['carga', 'corporal', 'tempo']) expect(all.some(e => e.kind === k)).toBe(true)
})

it('é idempotente', async () => {
  await ensureSeed()
  const n = await db.exercises.count()
  await ensureSeed()
  expect(await db.exercises.count()).toBe(n)
})

it('cria settings padrão', async () => {
  await ensureSeed()
  expect(await db.settings.get('app')).toEqual({ id: 'app', unit: 'kg', defaultRestSec: 90 })
})
