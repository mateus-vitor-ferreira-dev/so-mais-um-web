import styled, { css } from 'styled-components'
import Botao from '../Botao'
import { alvoDeToque, ate } from '../../styles/telas'

export const Conversa = styled.section`
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 240px);
  min-height: 420px;

  /* No celular a barra do topo é mais baixa, e os 240px deixavam 90px vazios embaixo. */
  ${ate.tablet} {
    height: calc(100dvh - 180px);
  }
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  background: ${({ theme }) => theme.colors.bgCard};
  overflow: hidden;
`

export const Lista = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[3]};
  padding: ${({ theme }) => theme.spacing[4]};
  overflow-y: auto;
  overscroll-behavior: contain;
`

export const Anteriores = styled(Botao).attrs({ tipo: 'discreto', tamanho: 'pequeno' })`
  align-self: center;
  padding: ${({ theme }) => theme.spacing[1]} ${({ theme }) => theme.spacing[3]};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.colors.bgCard};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  cursor: pointer;

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`

export const Carregando = styled.p`
  margin: auto;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`

export const Balao = styled.article<{ $doMeuLado: boolean; $falhou?: boolean }>`
  max-width: min(75%, 560px);
  padding: ${({ theme }) => theme.spacing[2]} ${({ theme }) => theme.spacing[3]};
  border-radius: ${({ theme }) => theme.radii.lg};
  border: 1px solid transparent;

  ${({ $doMeuLado, theme }) =>
    $doMeuLado
      ? css`
          align-self: flex-end;
          background: ${theme.colors.primaryLight};
          border-bottom-right-radius: ${theme.radii.sm};
        `
      : css`
          align-self: flex-start;
          background: ${theme.colors.bgPage};
          border-color: ${theme.colors.border};
          border-bottom-left-radius: ${theme.radii.sm};
        `}

  ${({ $falhou, theme }) =>
    $falhou &&
    css`
      border-color: ${theme.colors.error};
    `}
`

export const Autor = styled.span`
  display: block;
  margin-bottom: 2px;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.textSecondary};
`

export const Texto = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.textPrimary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.5;
  /* Quebra de linha do dono é conteúdo: Shift+Enter existe para isso. */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`

/** A linha a mais do balão — "escrito de: Estoque", para a equipe. */
export const Detalhe = styled.p`
  margin: ${({ theme }) => theme.spacing[1]} 0 0;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
  font-style: italic;
`

export const Rodape = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing[2]};
  margin-top: ${({ theme }) => theme.spacing[1]};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  /* \`textSecondary\`, e não \`textMuted\`: sobre o verde-claro do balão do dono,
     o horário dava 4,40:1, abaixo dos 4,5:1. */
  color: ${({ theme }) => theme.colors.textSecondary};

  [role='alert'] {
    color: ${({ theme }) => theme.colors.error};
  }
`

export const TentarDeNovo = styled(Botao).attrs({ tamanho: 'pequeno' })`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
  color: ${({ theme }) => theme.colors.primary};
  font-size: inherit;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`

export const Composer = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => theme.spacing[3]};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  textarea {
    width: 100%;
    resize: none;
    padding: ${({ theme }) => theme.spacing[2]} ${({ theme }) => theme.spacing[3]};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.md};
    background: ${({ theme }) => theme.colors.bgInput};
    color: ${({ theme }) => theme.colors.textPrimary};
    font: inherit;
    font-size: ${({ theme }) => theme.fontSizes.sm};

    /* 16px no celular: abaixo disso o Safari do iPhone dá zoom ao focar o campo. */
    ${ate.tablet} {
      font-size: ${({ theme }) => theme.fontSizes.md};
    }

    &:focus {
      outline: 2px solid ${({ theme }) => theme.colors.primary};
      outline-offset: 1px;
    }
  }
`

export const Acoes = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing[2]};
`

export const Contador = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.warningText};
`

export const BotaoEnviar = styled(Botao).attrs({ tipo: 'principal' })`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => theme.spacing[2]} ${({ theme }) => theme.spacing[4]};
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.textOnPrimary};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.primaryHover};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  ${alvoDeToque}
`
