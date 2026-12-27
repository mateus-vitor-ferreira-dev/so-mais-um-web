import styled, { keyframes } from 'styled-components'
import { ALVO_DE_TOQUE } from '../../styles/telas'

const desenhar = keyframes`from { stroke-dashoffset: 22; } to { stroke-dashoffset: 0; }`

export const Vaga = styled.span<{ $largura?: number }>`
  display: inline-flex;
  justify-content: center;
  min-width: ${({ $largura }) => $largura ? `${$largura}px` : 'min-content'};
  min-height: ${ALVO_DE_TOQUE};
`

export const BotaoDeSegurar = styled.button`
  --tempo-de-segurar: 1000ms;
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: ${ALVO_DE_TOQUE};
  min-height: ${ALVO_DE_TOQUE};
  padding: 10px 16px;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.colors.error};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.errorLight};
  color: ${({ theme }) => theme.colors.error};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  transition: border-radius 0.3s, inline-size 0.3s, transform 0.12s;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  &:disabled { opacity: 0.5; cursor: not-allowed; }
  &[aria-disabled='true'] { cursor: default; }

  .base, .preenchimento {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${({ theme }) => theme.spacing[2]};
  }

  .preenchimento {
    position: absolute;
    z-index: 1;
    inset: -1px;
    background: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.textOnError};
    clip-path: inset(0 100% 0 0);
    transition: clip-path 0.15s ease-out, background-color 0.2s;
  }

  &[data-estado='segurando'] { transform: scale(0.98); }
  &[data-estado='segurando'] .preenchimento {
    clip-path: inset(0);
    transition: clip-path var(--tempo-de-segurar) linear;
  }
  &[data-estado='enviando'] .preenchimento,
  &[data-estado='feito'] .preenchimento { clip-path: inset(0); }

  /* O peso extra vence o \`width: 100%\` que algumas telas dão ao botão. */
  &&&[data-estado='feito'] {
    flex: none;
    width: ${ALVO_DE_TOQUE};
    height: ${ALVO_DE_TOQUE};
    padding-inline: 0;
    border-color: ${({ theme }) => theme.colors.success};
    border-radius: 50%;
  }
  &[data-estado='feito'] .preenchimento {
    background: ${({ theme }) => theme.colors.success};
    color: ${({ theme }) => theme.colors.textOnPrimary};
  }
  &[data-estado='feito'] .base,
  &[data-estado='feito'] .rotulo { display: none; }

  .ok {
    display: none;
    width: 20px;
    height: 20px;
    stroke-width: 2.6;
    stroke-dasharray: 22;
  }
  &[data-estado='feito'] .ok {
    display: block;
    animation: ${desenhar} 0.35s 0.1s both;
  }

  @media (prefers-reduced-motion: reduce) {
    transition-duration: 0.01ms;
    &[data-estado='segurando'] { transform: none; }
    &[data-estado='segurando'] .preenchimento { transition-duration: var(--tempo-de-segurar); }
    .ok { animation-duration: 0.01ms !important; animation-delay: 0ms !important; }
  }
`

export const Dica = styled.span`
  display: block;
  min-height: 1.25em;
  margin-top: 4px;
  color: ${({ theme }) => theme.colors.error};
  font-size: ${({ theme }) => theme.fontSizes.xs};

  &:empty { display: none; }
`

export const LeitorDeTela = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
`
