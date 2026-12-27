import styled from 'styled-components'

const Asterisco = styled.span`
  &::after {
    content: '*';
    margin-left: 3px;
    color: ${({ theme }) => theme.colors.error};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`

/**
 * O asterisco de campo obrigatório, igual em todo formulário:
 * `<Label>Data<Obrigatorio /></Label>`, com `aria-required` no campo.
 *
 * Desenhado por CSS para não entrar no nome acessível do campo: quem usa leitor
 * de tela ouve "Data, obrigatório" pelo `aria-required`, e não "Data asterisco".
 */
export function Obrigatorio() {
  return <Asterisco aria-hidden />
}

const Nota = styled.p`
  /* Dentro de uma grade de campos, ocupa a linha inteira em vez de virar a 1ª coluna. */
  grid-column: 1 / -1;
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textSecondary};
`

/** Uma vez por formulário, no topo, para o asterisco não precisar ser adivinhado. */
export function NotaDeObrigatorios() {
  return <Nota>Campos com<Obrigatorio /> são obrigatórios.</Nota>
}
