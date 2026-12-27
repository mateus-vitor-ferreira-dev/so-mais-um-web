import styled from 'styled-components'
import Botao from '../../components/Botao'
import type { TomDoStatus } from '../../constants/statusDaPartida'
import { ALVO_DE_TOQUE, alvoDeToque, ate } from '../../styles/telas'

/* Largura, respiro e alinhamento são do layout (web#493): a página não
   repete o padding do conteúdo nem se centraliza por conta própria. */
export const Container = styled.div``

export const CreateButton = styled(Botao).attrs({ tipo: 'principal' })`
  ${ate.celular} { width: 100%; }
`

/**
 * O vazio de cada aba (#379).
 *
 * Mesmo desenho do `/times`, e de propósito: as duas telas dizem a mesma coisa
 * ("não há nada aqui, e é daqui que se sai disso"), e um segundo visual para o
 * mesmo estado só faria o produto parecer montado por duas pessoas que não se
 * falaram.
 */

export const Tabs = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing[6]};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  margin-bottom: ${({ theme }) => theme.spacing[6]};

  ${ate.celular} { gap: ${({ theme }) => theme.spacing[3]}; }
`

export const Tab = styled.button<{ $active?: boolean; }>`
  background: none;
  border: none;
  padding: ${({ theme }) => theme.spacing[3]} 0;
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ $active, theme }) =>
    $active ? theme.fontWeights.bold : theme.fontWeights.medium};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.primary : theme.colors.textSecondary};
  border-bottom: 3px solid
    ${({ $active, theme }) => ($active ? theme.colors.primary : 'transparent')};
  cursor: pointer;

  ${ate.tablet} { min-height: ${ALVO_DE_TOQUE}; }
  ${ate.celular} { flex: 1; }
`

export const PixBox = styled.div`
  background: ${({ theme }) => theme.colors.bgApp};
  border: 1px dashed ${({ theme }) => theme.colors.primary};
  padding: ${({ theme }) => theme.spacing[3]};
  border-radius: ${({ theme }) => theme.radii.md};
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: ${({ theme }) => theme.spacing[4]};

  span {
    color: ${({ theme }) => theme.colors.textPrimary};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    min-width: 0;
    overflow-wrap: anywhere;
  }

  button {
    background: transparent;
    border: none;
    color: ${({ theme }) => theme.colors.primary};
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: bold;
    ${alvoDeToque}
  }

  ${ate.celular} {
    align-items: flex-start;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing[2]};
    button { align-self: flex-end; }
  }
`

/**
 * O selo de status com a cor do tom (web#491), pelas mesmas cores semânticas do
 * tema — que o `contraste.test.ts` mede nos dois temas.
 */
export const SeloDeStatus = styled.span<{ $tom: TomDoStatus }>`
  white-space: nowrap;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  padding: 4px 8px;
  border-radius: ${({ theme }) => theme.radii.md};
  color: ${({ theme, $tom }) =>
    ({ aberta: theme.colors.success, cheia: theme.colors.warningText, fim: theme.colors.textSecondary, cancelada: theme.colors.error })[$tom]};
  background: ${({ theme, $tom }) =>
    ({ aberta: theme.colors.successLight, cheia: theme.colors.warningLight, fim: theme.colors.border, cancelada: theme.colors.errorLight })[$tom]};
`

export const AcoesDoStatus = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;

  > button,
  > [data-segurar-para-confirmar] { flex: 1; }
  > button { min-height: ${ALVO_DE_TOQUE}; }

  > [data-segurar-para-confirmar] > span:first-child,
  > [data-segurar-para-confirmar] button { width: 100%; }

  ${ate.celular} { flex-direction: column; align-items: stretch; }
`
