import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from './App'

it('mostra a barra inferior com as 4 abas', () => {
  render(<App />)
  for (const nome of ['Início', 'Histórico', 'Estatísticas', 'Fichas'])
    expect(screen.getByRole('link', { name: nome })).toBeInTheDocument()
})
