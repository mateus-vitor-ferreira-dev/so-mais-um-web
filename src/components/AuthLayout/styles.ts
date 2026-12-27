import styled from 'styled-components'
import { ate } from '../../styles/telas'

export const Wrapper = styled.div`
  display: flex;
  min-height: 100vh;
  font-family: ${({ theme }) => theme.fonts.sans};

  @media (max-width: 859px) {
    flex-direction: column;
  }
`

/* ── Painel da foto ────────────────────────────────────────────────────── */

export const LeftPanel = styled.section`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 58%;
  min-height: 100vh;
  padding: 48px;
  position: relative;
  overflow: hidden;
  background: #0a0a0a;

  @media (max-width: 859px) {
    width: 100%;
    min-height: 150px;
    height: 150px;
    padding: 20px;
  }

  @media (max-width: 859px) and (max-height: 739px) {
    display: none;
  }
`

/* Duas camadas absolutas preservam o crossfade sem esconder a foto sob um véu. */
export const BgImage = styled.div<{ $url?: string | null; $visible?: boolean }>`
  position: absolute;
  inset: 0;
  background: ${({ $url }) =>
    $url ? `url("${$url}") center/cover no-repeat` : '#0a1628'};
  transition: opacity 0.9s cubic-bezier(.22, 1, .36, 1);
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  z-index: 0;

  /* A faixa do celular é baixa: ancorar um pouco acima do meio mantém os rostos no quadro. */
  @media (max-width: 859px) {
    background-position: center 40%;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

/* Paradas em px porque a altura do texto é fixa: em % o contraste cairia em janela baixa. */
export const BgOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.9) 0,
    rgba(0, 0, 0, 0.8) 220px,
    rgba(0, 0, 0, 0.62) 380px,
    rgba(0, 0, 0, 0.3) 520px,
    rgba(0, 0, 0, 0.1) 640px,
    rgba(0, 0, 0, 0) 760px
  );
  z-index: 1;

  @media (max-width: 859px) {
    background: linear-gradient(
      to top,
      rgba(0, 0, 0, 0.82) 0%,
      rgba(0, 0, 0, 0.58) 55%,
      rgba(0, 0, 0, 0.12) 85%,
      rgba(0, 0, 0, 0) 100%
    );
  }
`

export const PanelContent = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  width: min(100%, 680px);

  @media (max-width: 859px) {
    gap: 0;
  }
`

export const Headline = styled.h2`
  max-width: 620px;
  margin: 0;
  color: #fff;
  font-size: clamp(2.25rem, 4vw, 3.75rem);
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  letter-spacing: -0.03em;
  line-height: 1.04;
  text-wrap: balance;

  @media (max-width: 859px) {
    max-width: 360px;
    font-size: 1.6rem;
    line-height: 1.08;
  }
`

/* ── Fatos em texto simples ────────────────────────────────────────────── */

export const StatsLine = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  color: #fff;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.5;

  @media (max-width: 859px) {
    display: none;
  }
`

export const StatFact = styled.span`
  display: inline-block;

  & + &::before {
    content: '·';
    margin: 0 10px;
    color: rgba(255, 255, 255, 0.78);
  }
`

export const StatValue = styled.span`
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

export const StatLabel = styled.span`
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`

/* ── Controles da vitrine ──────────────────────────────────────────────── */

export const ActiveSportRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;

  @media (max-width: 859px) {
    display: none;
  }
`

export const ActiveSportName = styled.span`
  color: #fff;
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`

export const RotationButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.48);
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.48);
  color: #fff;
  cursor: pointer;
  position: relative;

  /* alvo de 44 px sem aumentar o desenho */
  &::after {
    content: '';
    position: absolute;
    inset: -7px;
  }

  svg {
    width: 16px;
    height: 16px;
  }

  &:hover {
    background: rgba(0, 0, 0, 0.72);
    border-color: #fff;
  }

  &:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
`

export const SportButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  max-width: 638px;

  @media (max-width: 859px) {
    display: none;
  }
`

export const SportButton = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  padding: 0;
  border: 1px solid ${({ $active }) => $active ? '#fff' : 'rgba(255, 255, 255, 0.38)'};
  border-radius: 50%;
  background: ${({ $active }) => $active ? '#fff' : 'rgba(0, 0, 0, 0.58)'};
  /* cor fixa: o botão ativo é branco nos dois temas, e o verde do escuro some nele */
  color: ${({ $active }) => $active ? '#166534' : '#fff'};
  font-size: 24px;
  cursor: pointer;
  transition: background-color 180ms ease-out, border-color 180ms ease-out, color 180ms ease-out;

  &:hover {
    border-color: #fff;
    background: ${({ $active }) => $active ? '#fff' : 'rgba(0, 0, 0, 0.78)'};
  }

  &:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

/* ── Painel do formulário ──────────────────────────────────────────────── */

export const RightPanel = styled.main`
  flex: 1;
  min-width: 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  background: ${({ theme }) => theme.colors.bgPage};
  position: sticky;
  top: 0;
  align-self: flex-start;

  @media (max-width: 859px) {
    width: 100%;
    min-height: calc(100vh - 150px);
    position: static;
    padding: 16px 20px;
  }

  @media (max-width: 859px) and (max-height: 739px) {
    min-height: 100vh;
  }

  ${ate.celular} {
    padding-inline: ${({ theme }) => theme.spacing[4]};
  }
`

export const FormColumn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  width: 100%;
  max-width: 400px;
`

export const BrandLogo = styled.img`
  display: block;
  width: auto;
  height: 40px;
`

export const Card = styled.div`
  width: 100%;
  min-width: 0;
  padding: 32px 28px 24px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  background: ${({ theme }) => theme.colors.bgCard};
  box-shadow: ${({ theme }) => theme.shadows.lg};

  ${ate.celular} {
    padding: ${({ theme }) => theme.spacing[5]} ${({ theme }) => theme.spacing[4]};
    border-radius: ${({ theme }) => theme.radii.lg};
  }
`
