import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import Stats from './Stats'

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeed() })

async function addSupino(weeks: number) {
  for (let i = 0; i < weeks; i++) {
    const d = new Date(); d.setDate(d.getDate() - 7 * (weeks - 1 - i))
    await db.workouts.add({ id: `w${i}`, startedAt: d.toISOString(), finishedAt: d.toISOString(), exercises: [{ exerciseId: 'supino-reto', restSec: 90, sets: [{ load: 60 + i * 2.5, reps: 8, type: 'normal', done: true }] }] })
  }
}

it('banco vazio mostra "Ainda sem dados" nas 4 seções', async () => {
  render(<MemoryRouter><Stats /></MemoryRouter>)
  expect(await screen.findAllByText('Ainda sem dados')).toHaveLength(4)
})

it('4 treinos semanais mostram a projeção', async () => {
  await addSupino(4)
  render(<MemoryRouter><Stats /></MemoryRouter>)
  expect(await screen.findByTestId('projecao')).toBeInTheDocument()
})

it('3 treinos não mostram projeção', async () => {
  await addSupino(3)
  render(<MemoryRouter><Stats /></MemoryRouter>)
  await screen.findByText('Supino reto', { selector: 'option' })
  expect(screen.queryByTestId('projecao')).toBeNull()
})
