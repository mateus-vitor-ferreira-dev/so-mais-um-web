import { expect, it } from 'vitest'
import { situacao } from './situacao'
import type { AssinaturaDoAdmin } from '../../../types/api'

it('pagamento atrasado não fica verde enquanto o acesso ainda vale', () => {
  const daStripe = { origem: 'STRIPE', status: 'past_due', emDia: true, currentPeriodEnd: null } as AssinaturaDoAdmin
  expect(situacao(daStripe)).toEqual({ tom: 'alerta', rotulo: 'Pagamento atrasado' })
  expect(situacao({ ...daStripe, emDia: false }).tom).toBe('erro')
  expect(situacao({ ...daStripe, status: 'active' }).tom).toBe('ok')
})
