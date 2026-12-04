import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import History from './History'
import RunForm from './RunForm'

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeed() })

const runUi = () => <MemoryRouter initialEntries={['/corrida']}><Routes><Route path="/corrida/:id?" element={<RunForm />} /><Route path="/historico" element={<p>hist</p>} /></Routes></MemoryRouter>

it('salva corrida de 5 km em 25:00 e mostra o pace', async () => {
  const u = userEvent.setup()
  render(runUi())
  await u.type(await screen.findByLabelText('Distância (km)'), '5')
  await u.type(screen.getByLabelText('Minutos'), '25')
  expect(screen.getByText('5:00 /km')).toBeInTheDocument()
  await u.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(async () => expect(await db.runs.count()).toBe(1))
  expect((await db.runs.toArray())[0]).toMatchObject({ distanceKm: 5, durationSec: 1500, type: 'leve' })
})

it('não deixa salvar sem distância', async () => {
  const u = userEvent.setup()
  render(runUi())
  await u.type(await screen.findByLabelText('Minutos'), '25')
  expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled()
})

it('histórico lista treino e corrida do mais recente ao mais antigo', async () => {
  await db.templates.add({ id: 'A', name: 'Ficha A', updatedAt: '', exercises: [] })
  await db.workouts.add({ id: 'w', templateId: 'A', startedAt: '2026-11-30T10:00:00', finishedAt: '2026-11-30T11:00:00', exercises: [{ exerciseId: 'supino-reto', restSec: 90, sets: [{ load: 60, reps: 10, type: 'normal', done: true }] }] })
  await db.runs.add({ id: 'r', date: '2026-12-02', distanceKm: 5, durationSec: 1500, type: 'leve' })
  render(<MemoryRouter><History /></MemoryRouter>)
  const items = await screen.findAllByRole('listitem')
  expect(items[0]).toHaveTextContent('Corrida')
  expect(items[1]).toHaveTextContent('Ficha A')
})
