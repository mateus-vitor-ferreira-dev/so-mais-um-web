import styled from 'styled-components'
import { hoverDeCartao } from '../../styles/cartaoClicavel'
import { ALVO_DE_TOQUE, alvoDeToque, ate } from '../../styles/telas'

/* Largura, respiro e alinhamento são do layout (web#493): a página não
   repete o padding do conteúdo nem se centraliza por conta própria. */
export const Container = styled.div`
  max-width: 1000px;
`

export const BackLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  text-decoration: none;
  margin-bottom: ${({ theme }) => theme.spacing[4]};

  &:hover { color: ${({ theme }) => theme.colors.primary}; }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
    border-radius: 4px;
  }

  ${alvoDeToque}
`

export const Hero = styled.header`
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: ${({ theme }) => theme.spacing[6]};
  margin-bottom: ${({ theme }) => theme.spacing[6]};

  /* A marca ao lado do nome, e não acima: no mobile ela empilhada empurraria
     a meta do time para fora da primeira dobra (#314). */
  .identidade {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing[4]};
    margin-bottom: ${({ theme }) => theme.spacing[2]};
  }

  /* h2, e não h1: o título da página já é o h1 da barra do topo (#511). */
  h2 {
    font-size: ${({ theme }) => theme.fontSizes['2xl']};
    color: ${({ theme }) => theme.colors.textPrimary};
    margin-bottom: 0;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: ${({ theme }) => theme.spacing[4]};
    color: ${({ theme }) => theme.colors.textSecondary};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }

  .meta span {
    display: inline-flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing[2]};
  }

  .meta svg[data-modalidade] { font-size: 18px; }
`

export const CaptainActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-top: ${({ theme }) => theme.spacing[5]};
  padding-top: ${({ theme }) => theme.spacing[5]};
  border-top: 1px solid ${({ theme }) => theme.colors.borderLight};

  /* Empilha no celular: dois botões lado a lado numa tela estreita viram dois
     alvos pequenos e grudados, e o de apagar é o pior lugar para errar o dedo. */
  ${ate.celular} {
    flex-direction: column;
  }

  button { min-height: ${ALVO_DE_TOQUE}; }

  .exclusao-do-time {
    display: flex;
    align-items: flex-start;
    gap: ${({ theme }) => theme.spacing[3]};
    flex-basis: 100%;

    p {
      max-width: 58ch;
      margin: 0;
      color: ${({ theme }) => theme.colors.textSecondary};
      font-size: ${({ theme }) => theme.fontSizes.xs};
      line-height: 1.5;
    }
  }

  ${ate.celular} {
    .exclusao-do-time { flex-direction: column; }
  }
`

export const Section = styled.section`
  margin-bottom: ${({ theme }) => theme.spacing[8]};

  h2 {
    font-size: ${({ theme }) => theme.fontSizes.lg};
    color: ${({ theme }) => theme.colors.textPrimary};
    margin-bottom: ${({ theme }) => theme.spacing[4]};
  }
`

export const MemberList = styled.ul`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: ${({ theme }) => theme.spacing[3]};
`

export const MemberCard = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing[3]};
  min-width: 0;

  .avatar {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.primaryLight};
    color: ${({ theme }) => theme.colors.primaryDark};
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    overflow: hidden;
  }

  .avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .nome {
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textPrimary};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    overflow-wrap: anywhere;
  }

  .papel {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: ${({ theme }) => theme.fontSizes.xs};
    color: ${({ theme }) => theme.colors.textSecondary};
  }
`


export const PartidaList = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[3]};
`

export const PartidaCard = styled.li`
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  ${hoverDeCartao}

  a {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: ${({ theme }) => theme.spacing[3]};
    padding: ${({ theme }) => theme.spacing[4]};
    color: inherit;
    text-decoration: none;
    border-radius: inherit;
  }

  a:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  .quando {
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textPrimary};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }

  .onde {
    color: ${({ theme }) => theme.colors.textSecondary};
    font-size: ${({ theme }) => theme.fontSizes.xs};
  }

  .vagas {
    color: ${({ theme }) => theme.colors.textSecondary};
    font-size: ${({ theme }) => theme.fontSizes.xs};
  }
`

export const StatusChip = styled.span<{ $tom: 'aberta' | 'cheia' | 'fim' | 'cancelada' }>`
  border-radius: ${({ theme }) => theme.radii.full};
  padding: 2px ${({ theme }) => theme.spacing[3]};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: 700;

  background: ${({ theme, $tom }) =>
    $tom === 'aberta'    ? theme.colors.successLight
    : $tom === 'cheia'   ? theme.colors.warningLight
    : $tom === 'cancelada' ? theme.colors.errorLight
    : theme.colors.borderLight};

  color: ${({ theme, $tom }) =>
    $tom === 'aberta'    ? theme.colors.primaryDark
    : $tom === 'cheia'   ? theme.colors.warningText
    : $tom === 'cancelada' ? theme.colors.error
    : theme.colors.textSecondary};
`
