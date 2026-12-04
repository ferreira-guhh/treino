import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../db/schema'
import { ensureSeed } from '../db/seed'
import Exercises from './Exercises'
import TemplateEditor from './TemplateEditor'

beforeEach(async () => { await db.delete(); await db.open(); await ensureSeed() })

it('cria a ficha "A" com supino pela UI', async () => {
  const u = userEvent.setup()
  render(<MemoryRouter initialEntries={['/fichas/nova']}><Routes><Route path="/fichas/:id" element={<TemplateEditor />} /><Route path="/fichas" element={<p>lista</p>} /></Routes></MemoryRouter>)
  await u.type(await screen.findByLabelText('Nome da ficha'), 'A')
  await u.click(screen.getByRole('button', { name: 'Adicionar exercício' }))
  await u.type(screen.getByPlaceholderText('Buscar exercício'), 'supino reto')
  await u.click(await screen.findByRole('button', { name: 'Supino reto' }))
  await u.click(screen.getByRole('button', { name: 'Salvar' }))
  await waitFor(async () => expect(await db.templates.count()).toBe(1))
  const [t] = await db.templates.toArray()
  expect(t.name).toBe('A')
  expect(t.exercises[0]).toMatchObject({ exerciseId: 'supino-reto', sets: 3, rule: { type: 'dupla', repMin: 8, repMax: 12 }, restSec: 120 })
})

it('não exclui exercício custom usado em ficha', async () => {
  await db.exercises.add({ id: 'meu', name: 'Meu exercício', group: 'peito', kind: 'carga', lowerBody: false, defaultRestSec: 90, custom: true })
  await db.templates.add({ id: 't', name: 'A', updatedAt: '', exercises: [{ exerciseId: 'meu', sets: 3, restSec: 90, rule: { type: 'linear', reps: 5, step: 2.5 } }] })
  const u = userEvent.setup()
  render(<MemoryRouter><Exercises /></MemoryRouter>)
  await u.click(await screen.findByRole('button', { name: 'Excluir Meu exercício' }))
  expect(await screen.findByText('Exercício usado em fichas ou treinos')).toBeInTheDocument()
  expect(await db.exercises.get('meu')).toBeDefined()
})
