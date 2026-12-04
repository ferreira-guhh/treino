import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import { startWorkout } from '../domain/workout'
import Workout from './Workout'
import { RestTimerProvider } from '../hooks/RestTimerProvider'

beforeEach(async () => {
  await db.delete(); await db.open(); await ensureSeed()
  await db.templates.add({ id: 'A', name: 'A', updatedAt: '', exercises: [{ exerciseId: 'supino-reto', sets: 2, restSec: 120, rule: { type: 'dupla', repMin: 8, repMax: 12, step: 2.5 } }] })
})

const ui = (id: string) => <RestTimerProvider><MemoryRouter initialEntries={[`/treino/${id}`]}><Routes><Route path="/treino/:id" element={<Workout />} /></Routes></MemoryRouter></RestTimerProvider>

it('retoma o treino depois de fechar o app', async () => {
  const id = await startWorkout('A')
  const u = userEvent.setup()
  const first = render(ui(id))
  const load = await screen.findByLabelText('Carga série 1 de Supino reto')
  await u.clear(load)
  await u.type(load, '22,5')
  await u.click(screen.getByRole('checkbox', { name: 'Série 1 de Supino reto feita' }))
  await waitFor(async () => expect((await db.workouts.get(id))!.exercises[0].sets[0]).toMatchObject({ load: 22.5, done: true }))
  first.unmount()

  render(ui(id))
  expect(await screen.findByLabelText('Carga série 1 de Supino reto')).toHaveValue('22,5')
  expect(screen.getByRole('checkbox', { name: 'Série 1 de Supino reto feita' })).toBeChecked()
})

it('"Pular" com série anotada pede confirmação e não apaga se cancelar', async () => {
  const { vi } = await import('vitest')
  const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const id = await startWorkout('A')
  const u = userEvent.setup()
  render(ui(id))
  await u.click(await screen.findByRole('checkbox', { name: 'Série 1 de Supino reto feita' }))
  await u.click(screen.getByRole('button', { name: 'Pular' }))
  expect(confirmSpy).toHaveBeenCalled()
  expect((await db.workouts.get(id))!.exercises).toHaveLength(1)
  confirmSpy.mockRestore()
})
