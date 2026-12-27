import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, screen } from '../../test/render'
import Tournaments from './index'

vi.mock('../../components/PartidasParaApitar', () => ({ default: () => null }))
vi.mock('../../services/tournaments', () => ({
  listTournaments: vi.fn().mockResolvedValue({ data: [] }),
  createTournament: vi.fn(),
  createDivision: vi.fn(),
}))
vi.mock('../../services/places', () => ({
  mine: vi.fn().mockResolvedValue({ data: { data: [] } }),
}))
vi.mock('../../hooks/useTournamentFormats', () => ({
  useTournamentFormats: () => ({
    disponiveis: [{ id: 'KNOCKOUT', label: 'Eliminatório Simples', implemented: true }],
    rotulo: (id: string) => id,
  }),
}))
vi.mock('../../hooks/useSports', () => ({
  useSports: () => ({ sports: [{ id: 'FUTSAL', label: 'Futsal', icon: '', iconFallback: '' }] }),
}))
vi.mock('../../contexts/AuthContext', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useAuth: () => ({ user: { id: 'owner-1', role: 'OWNER' } }),
}))

describe('Torneios — campos obrigatórios', () => {
  beforeEach(() => vi.clearAllMocks())

  it('marca os quatro campos exigidos pela API e não marca os opcionais', async () => {
    const { user } = renderWithProviders(<Tournaments />)
    await user.click(screen.getByRole('button', { name: /novo torneio/i }))

    expect(screen.getByLabelText('Nome do torneio')).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText('Modalidade')).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText('Formato')).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText('Estabelecimento')).toHaveAttribute('aria-required', 'true')
    expect(screen.getByLabelText('Data de início')).not.toHaveAttribute('aria-required')
    expect(screen.getByLabelText('Taxa de inscrição (R$)')).not.toHaveAttribute('aria-required')
  })
})
