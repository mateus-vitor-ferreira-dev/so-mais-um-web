import styled from 'styled-components'
import Botao from '../../components/Botao'
import { hoverDeCartao } from '../../styles/cartaoClicavel'
import { ALVO_DE_TOQUE, alvoDeToque, ate } from '../../styles/telas'

/* Largura, respiro e alinhamento são do layout (web#493): a página não
   repete o padding do conteúdo nem se centraliza por conta própria. */
export const Container = styled.div``

export const CreateButton = styled(Botao).attrs({ tipo: 'principal' })`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing[2]};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.textOnPrimary};
  border: none;
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing[3]} ${({ theme }) => theme.spacing[5]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;

  &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }

  /* O foco precisa aparecer: a issue pede navegação por teclado, e o
     outline: none que os resets costumam trazer apaga a única pista de onde
     o cursor está para quem não usa mouse. */
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primaryDark};
    outline-offset: 2px;
  }

  &:disabled { opacity: 0.6; cursor: not-allowed; }

  ${alvoDeToque}
  ${ate.celular} { width: 100%; }
`

export const Grid = styled.ul`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: ${({ theme }) => theme.spacing[4]};
`

export const TeamCard = styled.li`
  background: ${({ theme }) => theme.colors.bgCard};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  ${hoverDeCartao}

  /* O cartão inteiro é o link. Um <a> em volta do conteúdo dá alvo grande no
     dedo e uma parada só no Tab — em vez de o teclado percorrer nome, cidade e
     modalidade como se fossem três destinos. */
  a {
    display: block;
    padding: ${({ theme }) => theme.spacing[5]};
    color: inherit;
    text-decoration: none;
    border-radius: inherit;
  }

  a:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  /* A marca e o nome na mesma linha, alinhados pelo centro: a marca é
     quadrada e o nome pode quebrar em duas linhas num nome longo (#314). */
  .identidade {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing[3]};
    margin-bottom: ${({ theme }) => theme.spacing[2]};
  }

  .nome {
    font-size: ${({ theme }) => theme.fontSizes.lg};
    font-weight: 700;
    color: ${({ theme }) => theme.colors.textPrimary};
    /* O espaço abaixo passou a ser do .identidade, que envolve os dois. */
    margin-bottom: 0;
  }

  .linha {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.spacing[2]};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    color: ${({ theme }) => theme.colors.textSecondary};
    margin-top: ${({ theme }) => theme.spacing[2]};

    svg[data-modalidade] { font-size: 18px; }
  }
`



/**
 * O último cartão da grade, que chama para criar outro time (#492).
 *
 * Tracejado e sem fundo, para não se passar por um time de verdade: é um
 * lugar vazio que convida, e não mais um item da lista.
 */
export const CartaoDeNovoTime = styled.li`
  button {
    width: 100%;
    height: 100%;
    min-height: 160px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: ${({ theme }) => theme.spacing[2]};
    padding: ${({ theme }) => theme.spacing[5]};
    background: transparent;
    border: 1.5px dashed ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.xl};
    color: ${({ theme }) => theme.colors.textSecondary};
    font-family: inherit;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
  }

  button:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.primary};
  }

  button:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  button { ${alvoDeToque} }

  .icone {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: ${({ theme }) => theme.radii.full};
    background: ${({ theme }) => theme.colors.primarySubtle};
    color: ${({ theme }) => theme.colors.primary};
  }

  .titulo {
    font-size: ${({ theme }) => theme.fontSizes.md};
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textPrimary};
  }

  .texto {
    font-size: ${({ theme }) => theme.fontSizes.sm};
    max-width: 240px;
  }
`

export const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: ${({ theme }) => theme.colors.bgOverlay};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing[4]};
  z-index: 50;
`

export const ModalContent = styled.div`
  background: ${({ theme }) => theme.colors.bgCard};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: ${({ theme }) => theme.spacing[6]};
  width: 100%;
  max-width: 420px;
  max-height: 90vh;
  overflow-y: auto;

  ${ate.celular} { padding: ${({ theme }) => theme.spacing[4]}; }

  h2 {
    font-size: ${({ theme }) => theme.fontSizes.xl};
    color: ${({ theme }) => theme.colors.textPrimary};
    margin-bottom: ${({ theme }) => theme.spacing[5]};
  }
`

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing[4]};

  label {
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing[1]};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textPrimary};
  }

  input, select {
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.radii.lg};
    padding: ${({ theme }) => theme.spacing[3]};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: 400;
    ${ate.tablet} { min-height: ${ALVO_DE_TOQUE}; font-size: ${({ theme }) => theme.fontSizes.md}; }
  }

  input:focus-visible, select:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 0;
  }

  .detalhe {
    color: ${({ theme }) => theme.colors.textSecondary};
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: 400;
    margin-top: -8px;
  }

  .erro {
    color: ${({ theme }) => theme.colors.error};
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: 500;
  }
  /* O grupo de cores é fieldset/legend porque é um grupo de rádio de verdade
     (#314) — mas a moldura padrão do navegador destoa dos outros campos. Ela
     sai, e a legenda passa a se parecer com os labels vizinhos. */
  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing[2]};
  }

  legend {
    padding: 0;
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textPrimary};
  }

`

export const ButtonGroup = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing[3]};
  margin-top: ${({ theme }) => theme.spacing[2]};

  button { flex: 1; }

  ${ate.tablet} { button { min-height: ${ALVO_DE_TOQUE}; } }
  ${ate.celular} { flex-direction: column-reverse; }
`

export const SecondaryButton = styled(Botao)`
  background: transparent;
  color: ${({ theme }) => theme.colors.textSecondary};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.spacing[3]} ${({ theme }) => theme.spacing[5]};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: 600;
  cursor: pointer;

  &:hover { background: ${({ theme }) => theme.colors.borderLight}; }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  ${alvoDeToque}
`
