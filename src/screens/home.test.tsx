import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import Home from './Home'
import Settings from './Settings'

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeed() })

it('com treino ativo mostra "Continuar treino"', async () => {
  await db.workouts.add({ id: 'ativo', startedAt: new Date().toISOString(), exercises: [] })
  render(<MemoryRouter><Home /></MemoryRouter>)
  expect(await screen.findByRole('link', { name: /Continuar treino/ })).toHaveAttribute('href', '/treino/ativo')
})

it('sem treino ativo não mostra o cartão', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  await screen.findByRole('button', { name: 'Registrar corrida' })
  expect(screen.queryByText(/Continuar treino/)).toBeNull()
})

it('trocar unidade para lb salva nos ajustes', async () => {
  const u = userEvent.setup()
  render(<MemoryRouter><Settings /></MemoryRouter>)
  await u.selectOptions(await screen.findByLabelText('Unidade de carga'), 'lb')
  await waitFor(async () => expect((await db.settings.get('app'))!.unit).toBe('lb'))
})
