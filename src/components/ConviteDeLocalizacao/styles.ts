import styled from 'styled-components'
import Botao from '../Botao'
import { ALVO_DE_TOQUE, alvoDeToque, telaDeToque } from '../../styles/telas'

export const Caixa = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[5]};
  /* Espaço para o X não encostar no texto em tela estreita. */
  padding-right: ${({ theme }) => theme.spacing[8]};
  border-radius: ${({ theme }) => theme.radii.lg};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bgCard};

  p {
    margin: 0;
    font-size: ${({ theme }) => theme.fontSizes.sm};
    color: ${({ theme }) => theme.colors.textSecondary};
    line-height: 1.5;
    max-width: 60ch;
  }
`

export const Acoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[3]};
`

/* Contorno, e não verde cheio: o cheio é da ação principal da tela, e este
   convite aparece ao lado dela. */
export const BotaoPrimario = styled(Botao).attrs({ tipo: 'secundario' })`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px ${({ theme }) => theme.spacing[4]};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.primarySubtle};
  color: ${({ theme }) => theme.colors.primary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.textOnPrimary};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  ${alvoDeToque}
`

export const BotaoSecundario = styled(Botao)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px ${({ theme }) => theme.spacing[4]};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.textPrimary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  ${alvoDeToque}
`

/**
 * O dispensar fica no canto, e não entre as ações.
 *
 * Botão de recusa do mesmo tamanho e peso dos de aceite transforma o convite
 * numa pergunta de três respostas, e a resposta mais fácil de dar passa a ser a
 * que não resolve nada. Aqui ele é alcançável — foco, `aria-label`, área de
 * toque de 32px (44px em tela de toque) — e discreto.
 */
export const Dispensar = styled(Botao).attrs({ tipo: 'discreto', tamanho: 'pequeno' })`
  position: absolute;
  top: ${({ theme }) => theme.spacing[2]};
  right: ${({ theme }) => theme.spacing[2]};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.borderLight};
    color: ${({ theme }) => theme.colors.textPrimary};
  }

  ${telaDeToque} {
    top: 0;
    right: 0;
    width: ${ALVO_DE_TOQUE};
    height: ${ALVO_DE_TOQUE};
  }
`
