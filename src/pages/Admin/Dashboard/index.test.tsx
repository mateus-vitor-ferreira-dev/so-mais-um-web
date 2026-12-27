import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders, screen, within } from '../../../test/render'
import api from '../../../services/api'
import AdminDashboard from './index'

describe('Visão Geral do admin', () => {
  it('contrato que venceu pela data aparece como vencido, e não como ativo', async () => {
    const contrato = {
      id: 'a1', owner: { name: 'Joana', email: 'joana@arena.com' }, place: { name: 'Arena Lavras' },
      planName: 'Pro', monthlyValue: '79,90', status: 'active', origem: 'MANUAL',
      currentPeriodEnd: '2020-01-10T12:00:00.000Z', emDia: false, registradaPor: null, registradaEm: null,
    }
    vi.spyOn(api, 'get').mockImplementation((rota) => Promise.resolve({
      data: { data: rota === '/admin/subscriptions' ? [contrato] : rota === '/admin/stats' ? { totalArenas: 1, active: 0, revenue: '0,00', expiring: 1 } : [] },
    }) as never)

    renderWithProviders(<AdminDashboard />)

    const linha = within((await screen.findByText('Arena Lavras')).closest('tr')!)
    expect(linha.getByText('Vencida')).toBeInTheDocument()
    expect(linha.queryByText('Ativo')).not.toBeInTheDocument()
  })
})
