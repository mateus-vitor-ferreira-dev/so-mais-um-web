import type { AppTheme } from '../styles/theme'
import type { UserRole } from '../types/api'

type Cor = keyof AppTheme['colors']

/** O par de tokens de cada papel: o fundo claro e o texto que passa dos 4,5:1 sobre ele. */
export interface TomDoPapel {
  fundo: Cor
  texto: Cor
}

interface Papel extends TomDoPapel {
  label: string
}

/**
 * O rótulo e o tom de cada papel, para o `RoleBadge` e o avatar da Gestão de
 * Usuários desenharem a mesma cor.
 *
 * As chaves continuam sendo os valores do contrato da API. Só os rótulos
 * mostrados para a pessoa são traduzidos.
 *
 * Tokens, e não hexadecimal (#511): o azul antigo dava 4,24 sobre o próprio
 * fundo, e no escuro o selo continuava claro no meio da tabela escura.
 */
const PAPEIS: Record<UserRole, Papel> = {
  ADMIN:  { label: 'Administrador', fundo: 'warningLight', texto: 'warningText' },
  OWNER:  { label: 'Proprietário',  fundo: 'primaryLight', texto: 'primaryDark' },
  PLAYER: { label: 'Jogador',       fundo: 'infoLight',    texto: 'infoText' },
}

export function papel(role: UserRole): Papel {
  // Papel que a API criar antes do app: rótulo genérico, e não tela quebrada.
  return PAPEIS[role] ?? { ...PAPEIS.PLAYER, label: 'Usuário' }
}
