import styled, { css } from 'styled-components'
import { cartaoClicavel } from '../../styles/cartaoClicavel'
import { ate } from '../../styles/telas'

/* Largura, respiro e alinhamento são do layout (web#493): a página não
   repete o padding do conteúdo nem se centraliza por conta própria. */
export const Container = styled.div``

export const StatsCard = styled.div`
  background: ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: ${({ theme }) => theme.spacing[6]};
  color: ${({ theme }) => theme.colors.textOnPrimary};
  display: flex;
  justify-content: space-around;
  margin-bottom: ${({ theme }) => theme.spacing[8]};
  box-shadow: ${({ theme }) => theme.shadows.md};

  /* Os três lado a lado também no celular: em coluna, eles ocupavam um terço da tela. */
  ${ate.celular} { padding: ${({ theme }) => theme.spacing[4]} ${({ theme }) => theme.spacing[2]}; gap: ${({ theme }) => theme.spacing[2]}; }

  .stat-item {
    flex: 1;
    min-width: 0;
    text-align: center;
    h2 {
      font-size: ${({ theme }) => theme.fontSizes['3xl']};
      margin-bottom: 4px;
    }
    /* Sem opacidade: o textOnPrimary a 80% dava 3,81:1 sobre o verde (axe, #511). */
    p {
      font-size: ${({ theme }) => theme.fontSizes.sm};
    }
  }
`

export const Section = styled.div`
  margin-bottom: ${({ theme }) => theme.spacing[8]};

  h3 {
    font-size: ${({ theme }) => theme.fontSizes.xl};
    color: ${({ theme }) => theme.colors.textPrimary};
    margin-bottom: ${({ theme }) => theme.spacing[4]};
  }
`

export const TagsGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing[3]};
`

export const TagChip = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[2]};
  background: ${({ theme }) => theme.colors.primaryLight};
  border: 1px solid ${({ theme }) => theme.colors.primary};
  border-radius: ${({ theme }) => theme.radii.full};
  padding: ${({ theme }) => theme.spacing[2]} ${({ theme }) => theme.spacing[4]};

  .label {
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: 600;
    color: ${({ theme }) => theme.colors.primaryDark};
  }

  .count {
    background: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.textOnPrimary};
    border-radius: ${({ theme }) => theme.radii.full};
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: 700;
    padding: 2px 8px;
  }
`

export const ReviewList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[4]};
`

export const ReviewCard = styled.div<{ $clicavel?: boolean }>`
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing[4]} ${({ theme }) => theme.spacing[5]};
  box-shadow: ${({ theme }) => theme.shadows.sm};

  /* O cartão inteiro leva ao perfil da pessoa; o nome é por onde o teclado
     entra, como nos cartões de partida e de torneio. */
  ${({ $clicavel }) => $clicavel && css`${cartaoClicavel}`}
`

export const ReviewHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-bottom: ${({ theme }) => theme.spacing[3]};

  .avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.primaryLight};
    color: ${({ theme }) => theme.colors.primaryDark};
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 16px;
    flex-shrink: 0;
  }

  .meta {
    flex: 1;
    min-width: 0;

    .reviewer-name {
      font-weight: 600;
      color: ${({ theme }) => theme.colors.textPrimary};
      font-size: ${({ theme }) => theme.fontSizes.md};
      overflow-wrap: anywhere;
    }

    .game-info {
      font-size: ${({ theme }) => theme.fontSizes.xs};
      color: ${({ theme }) => theme.colors.textSecondary};
      margin-top: 2px;
    }
  }

  .stars {
    display: inline-flex;
    gap: 2px;
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.warning};
  }

  ${ate.celular} { align-items: flex-start; }
`

export const TagBadge = styled.span`
  display: inline-block;
  background: ${({ theme }) => theme.colors.infoLight};
  color: ${({ theme }) => theme.colors.infoText};
  border-radius: ${({ theme }) => theme.radii.full};
  padding: 2px 10px;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: 600;
  margin-bottom: ${({ theme }) => theme.spacing[2]};
`

export const ReviewComment = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textSecondary};
  font-style: italic;
  margin-top: ${({ theme }) => theme.spacing[2]};
  padding-top: ${({ theme }) => theme.spacing[2]};
  border-top: 1px solid ${({ theme }) => theme.colors.borderLight};
`
