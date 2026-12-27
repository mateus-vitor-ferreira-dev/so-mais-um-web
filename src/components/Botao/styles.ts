import styled, { css, keyframes } from 'styled-components'
import { alvoDeToque } from '../../styles/telas'

export type TipoDoBotao = 'principal' | 'secundario' | 'discreto' | 'perigo'
export type TamanhoDoBotao = 'normal' | 'pequeno'

const girar = keyframes`to { transform: rotate(360deg); }`

const porTipo = {
  principal: css`
    background: ${({ theme }) => theme.colors.primary};
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.textOnPrimary};
    &:hover:not(:disabled, [aria-disabled='true']) { background: ${({ theme }) => theme.colors.primaryHover}; }
  `,
  secundario: css`
    background: ${({ theme }) => theme.colors.bgCard};
    border-color: ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.textSecondary};
    &:hover:not(:disabled, [aria-disabled='true']) {
      background: ${({ theme }) => theme.colors.borderLight};
      color: ${({ theme }) => theme.colors.textPrimary};
    }
  `,
  discreto: css`
    background: transparent;
    border-color: transparent;
    color: ${({ theme }) => theme.colors.textSecondary};
    &:hover:not(:disabled, [aria-disabled='true']) {
      background: ${({ theme }) => theme.colors.borderLight};
      color: ${({ theme }) => theme.colors.textPrimary};
    }
  `,
  perigo: css`
    background: ${({ theme }) => theme.colors.errorLight};
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
    &:hover:not(:disabled, [aria-disabled='true']) {
      background: ${({ theme }) => theme.colors.error};
      color: ${({ theme }) => theme.colors.textOnError};
    }
  `,
}

export const Base = styled.button<{ $tipo: TipoDoBotao; $tamanho: TamanhoDoBotao }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  min-width: 0;
  padding: ${({ $tamanho }) => $tamanho === 'pequeno' ? '7px 12px' : '10px 16px'};
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radii.md};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  line-height: 1.25;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s, color 0.15s;
  ${({ $tipo }) => porTipo[$tipo]}
  ${alvoDeToque}

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  &:disabled,
  &[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Sem isto o ícone senta na linha de base do texto e fica alto. */
  > .icone { display: inline-flex; }

  > svg, > .icone > svg {
    width: 1.15em;
    height: 1.15em;
    flex: none;
  }

  > span:last-child {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${({ theme }) => theme.spacing[2]};
  }

  > span:last-child > svg {
    width: 1.15em;
    height: 1.15em;
    flex: none;
  }

  .girando { animation: ${girar} 0.8s linear infinite; }

  @media (prefers-reduced-motion: reduce) {
    transition-duration: 0.01ms;
    .girando { animation-duration: 1.6s; }
  }
`
