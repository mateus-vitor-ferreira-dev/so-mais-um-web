import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders, screen, waitFor } from '../../../test/render'
import AdminUsers from './index'

vi.mock('../../../services/admin')
vi.mock('../../../components/DashboardLayout/pageHeader', () => ({ usePageHeader: () => {} }))

import * as adminService from '../../../services/admin'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(adminService.listUsers).mockResolvedValue({
    success: true,
    data: [{
      id: 'u1',
      name: 'Ana Jogadora',
      email: 'ana@exemplo.com',
      role: 'PLAYER',
      badge: null,
      createdAt: '2026-09-15T15:00:00.000Z',
      _count: { placesOwned: 0, matchesCreated: 2, participations: 4 },
    }],
    pagina: {
      proximo: null,
      total: 1,
      porPapel: { PLAYER: 1, OWNER: 0, ADMIN: 0 },
    },
  })
})

describe('AdminUsers — papéis em português', () => {
  it('traduz a interface sem traduzir o valor enviado à API', async () => {
    const { user } = renderWithProviders(<AdminUsers />)

    expect(await screen.findByText('Ana Jogadora')).toBeInTheDocument()
    expect(screen.getByText('Jogador')).toBeInTheDocument()
    expect(screen.getByText('15/09/2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Proprietários' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Administradores' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Proprietários' }))

    await waitFor(() => expect(adminService.listUsers).toHaveBeenLastCalledWith(
      { role: 'OWNER', busca: '' },
      { cursor: undefined },
    ))
  })
})
