import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, screen } from '../../test/render'
import Tournaments from './index'
import { listTournaments } from '../../services/tournaments'
import { mine } from '../../services/places'
import type { Tournament } from '../../types/api'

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
  useAuth: () => ({ user: usuario }),
}))

const usuario = vi.hoisted(() => ({ id: 'owner-1', role: 'OWNER' }))

const torneio = (id: string, status: Tournament['status']) =>
  ({ id, name: id, status, format: 'KNOCKOUT', sportType: 'FUTSAL', startDate: null, endDate: null }) as Tournament

describe('Torneios — a lista', () => {
  const lista = [torneio('Rascunho da casa', 'DRAFT'), torneio('Copa passada', 'FINISHED'), torneio('Copa aberta', 'OPEN')]

  it('mostra primeiro o que está aberto, e esconde rascunho de quem não organiza', async () => {
    usuario.role = 'PLAYER'
    vi.mocked(listTournaments).mockResolvedValueOnce({ data: lista } as never)
    renderWithProviders(<Tournaments />)

    const aberta = await screen.findByText('Copa aberta')
    const passada = screen.getByText('Copa passada')
    expect(aberta.compareDocumentPosition(passada) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByText('Rascunho da casa')).not.toBeInTheDocument()
    usuario.role = 'OWNER'
  })

  it('no mesmo status, a data mais próxima vem antes e a sem data por último', async () => {
    vi.mocked(listTournaments).mockResolvedValueOnce({ data: [
      torneio('Copa sem data', 'OPEN'),
      { ...torneio('Copa de outubro', 'OPEN'), startDate: '2026-10-05T12:00:00.000Z' },
      { ...torneio('Copa de setembro', 'OPEN'), startDate: '2026-09-30T12:00:00.000Z' },
    ] } as never)
    renderWithProviders(<Tournaments />)

    const nomes = (await screen.findAllByText(/^Copa /)).map((n) => n.textContent)
    expect(nomes).toEqual(['Copa de setembro', 'Copa de outubro', 'Copa sem data'])
  })

  it('o dono vê o rascunho do seu espaço, e não o de outro', async () => {
    vi.mocked(mine).mockResolvedValueOnce({ data: { data: [{ id: 'meu-espaco' }] } } as never)
    vi.mocked(listTournaments).mockResolvedValueOnce({ data: [
      { ...torneio('Rascunho da casa', 'DRAFT'), placeId: 'meu-espaco' },
      { ...torneio('Rascunho do vizinho', 'DRAFT'), placeId: 'outro-espaco' },
    ] } as never)
    renderWithProviders(<Tournaments />)
    expect(await screen.findByText('Rascunho da casa')).toBeInTheDocument()
    expect(screen.queryByText('Rascunho do vizinho')).not.toBeInTheDocument()
  })

  it('com uma data só, diz qual é', async () => {
    vi.mocked(listTournaments).mockResolvedValueOnce({ data: [
      { ...torneio('Copa', 'OPEN'), startDate: '2026-10-05T12:00:00.000Z' },
    ] } as never)
    renderWithProviders(<Tournaments />)
    expect(await screen.findByText(/^Começa em /)).toBeInTheDocument()
  })
})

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
