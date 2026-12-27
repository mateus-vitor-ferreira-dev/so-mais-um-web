import styled from 'styled-components'
import Botao from '../../../components/Botao'
import { TabelaResponsiva } from '../../../components/TabelaResponsiva'
export { CaixaDaTabela } from '../../../components/TabelaResponsiva'
import { ALVO_DE_TOQUE, alvoDeToque, ate } from '../../../styles/telas'
import type { TomDoPapel } from '../../../constants/papeis'

export const FilterBar = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 12px 16px;
  margin-bottom: 16px;
  box-shadow: ${({ theme }) => theme.shadows.sm};

  /* No celular, uma coisa por linha: a busca, os papéis e o convite. Lado a
     lado, os quatro papéis e o botão empurravam o "ADMIN" para fora da tela. */
  ${ate.tablet} {
    padding: 12px;
  }
`

export const SearchInput = styled.input`
  flex: 1 1 220px;
  min-width: 0;
  max-width: 320px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  padding: 7px 12px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textPrimary};
  background: ${({ theme }) => theme.colors.bgApp};
  outline: none;

  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  ${alvoDeToque}

  /* 16px no celular: abaixo disso o Safari do iPhone dá zoom ao focar o campo. */
  ${ate.tablet} {
    flex-basis: 100%;
    max-width: none;
    font-size: ${({ theme }) => theme.fontSizes.md};
  }
`

export const RoleFilters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  /* Os quatro papéis em partes iguais: com quebra livre, o último descia
     sozinho para a linha de baixo. No celular, dois a dois: "Administradores"
     não cabe em um quarto da largura. */
  ${ate.tablet} {
    flex-basis: 100%;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  ${ate.celular} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`

export const RoleBtn = styled.button<{ active?: boolean; }>`
  padding: 6px 14px;
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  cursor: pointer;
  border: 1px solid ${({ theme, active }) => active ? theme.colors.primary : theme.colors.border};
  background: ${({ theme, active }) => active ? theme.colors.primary : theme.colors.bgApp};
  color: ${({ theme, active }) => active ? theme.colors.textOnPrimary : theme.colors.textSecondary};
  transition: all 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme, active }) => active ? theme.colors.textOnPrimary : theme.colors.primary};
  }

  ${alvoDeToque}

  ${ate.tablet} {
    padding: 6px 4px;
  }
`

export const BotaoConvidar = styled(Botao).attrs({ tipo: 'principal' })`
  ${ate.tablet} {
    flex-basis: 100%;
  }
`

/**
 * A tabela de usuários: a `TabelaResponsiva` do app (web#511). No celular cada
 * usuário vira um cartão, com a troca de papel no pé; antes a tabela tinha
 * 870px, e as ações ficavam fora de uma tela de 390.
 */
/* Cartão também quando a tabela tem menos de 860px: com a barra lateral, de
   1024 a ~1280px, seis colunas mais as ações passavam da borda (#511, computador). */
export const Tabela = styled(TabelaResponsiva).attrs({ $cartaoAbaixoDe: 860 })`
  box-shadow: ${({ theme }) => theme.shadows.sm};

  td { vertical-align: middle; }
  th.centro, td.centro { text-align: center; }
  tbody tr:hover td { background: ${({ theme }) => theme.colors.primarySubtle}; }

  ${ate.tablet} {
    box-shadow: none;
    tbody tr:hover td { background: transparent; }
    th.centro, td.centro { text-align: left; }
    /* O selo do papel na largura do texto, e não esticado na célula do cartão. */
    td[data-rotulo] > * { justify-self: start; }
    /* O admin não tem troca de papel: sem isso o cartão dele ganha um pé vazio. */
    td.acoes:empty { display: none; }
  }
`

export const Usuario = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`

/* As iniciais usam o par do selo do papel: a cor com 22 de alfa por cima do
   cartão escuro dava 2,95:1 (#511). */
export const AvatarCell = styled.div<{ $tom: TomDoPapel }>`
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: ${({ theme, $tom }) => theme.colors[$tom.fundo]};
  color: ${({ theme, $tom }) => theme.colors[$tom.texto]};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
`

export const UserMeta = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    color: ${({ theme }) => theme.colors.textPrimary};
  }
`

export const UserEmail = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`

export const ActionBtn = styled(Botao).attrs({ tamanho: 'pequeno' })``

/* ── Modal compartilhado (convite + confirmação de role) ─────────────────────── */
export const ModalWrap = styled.div`
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  /* A margem do modal no celular: sem ela a caixa encosta nas bordas da tela. */
  padding: 16px;
`

export const ModalOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: ${({ theme }) => theme.colors.bgOverlay};
`

export const ModalBox = styled.div`
  position: relative;
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: 28px 32px;
  width: 100%;
  max-width: 420px;
  box-shadow: ${({ theme }) => theme.shadows.lg};

  ${ate.celular} {
    padding: 22px 20px;
  }
`

export const ModalTitle = styled.h3`
  margin: 0 0 6px;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  color: ${({ theme }) => theme.colors.textPrimary};
`

export const ModalText = styled.p`
  margin: 0 0 20px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  line-height: 1.6;
`

export const ModalInput = styled.input`
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border: 1.5px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textPrimary};
  background: ${({ theme }) => theme.colors.bgInput};
  outline: none;
  box-sizing: border-box;
  margin-bottom: 16px;
  transition: border-color 0.15s;

  &:focus { border-color: ${({ theme }) => theme.colors.primary}; }
  &::placeholder { color: ${({ theme }) => theme.colors.textMuted}; }

  ${ate.tablet} {
    height: ${ALVO_DE_TOQUE};
    font-size: ${({ theme }) => theme.fontSizes.md};
  }
`

export const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;

  /* No celular os dois botões dividem a linha, com alvo de toque inteiro. */
  ${ate.celular} {
    & > button { flex: 1 1 0; min-height: ${ALVO_DE_TOQUE}; }
  }
`

export const ModalCancelBtn = styled(Botao)``

export const ModalConfirmBtn = styled(Botao).attrs<{ $danger?: boolean }>(({ $danger }) => ({
  tipo: $danger ? 'perigo' : 'principal',
}))<{ $danger?: boolean }>``


export const ErrorMsg = styled.p`
  color: ${({ theme }) => theme.colors.error};
  background: ${({ theme }) => theme.colors.errorLight};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 12px 16px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  margin-bottom: 16px;
`
