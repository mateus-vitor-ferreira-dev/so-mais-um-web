import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, renderWithProviders, screen } from '../../test/render'
import Home from './index'

const scrollIntoView = vi.fn()

vi.mock('../../contexts/AuthContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../contexts/AuthContext')>()),
  useAuth: () => ({ user: { id: 'jogador-1', name: 'Mateus', stats: null } }),
}))
vi.mock('../../hooks/useSports', () => ({
  useSports: () => ({
    sports: [
      { id: 'SOCIETY', label: 'Society', icon: 'society', iconFallback: null },
      { id: 'VOLEI', label: 'Vôlei', icon: 'volei', iconFallback: null },
    ],
  }),
}))
vi.mock('../../services/playerService', () => ({
  playerService: {
    searchEvents: vi.fn().mockResolvedValue([]),
    getMyParticipatingEvents: vi.fn().mockResolvedValue([]),
  },
}))
vi.mock('../../components/PartidasPerto', () => ({ PartidasPerto: () => null }))
vi.mock('../../components/DashboardLayout/pageHeader', () => ({ usePageHeader: () => {} }))

beforeEach(() => {
  scrollIntoView.mockClear()
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value: scrollIntoView,
  })
})

describe('Home — modalidades por teclado', () => {
  it('rola o chip focado para dentro da faixa visível', () => {
    renderWithProviders(<Home />)
    scrollIntoView.mockClear()

    fireEvent.focus(screen.getByRole('button', { name: /vôlei/i }))

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'nearest',
      inline: 'nearest',
    })
  })
})
