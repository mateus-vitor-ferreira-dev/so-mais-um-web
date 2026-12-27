/**
 * Exemplo de teste de componente — este é o padrão que o time segue.
 *
 * Repare no que ele NÃO faz: não importa `Badge` de `./styles`, não checa
 * nome de classe gerada pelo styled-components e não inspeciona estado
 * interno. Ele olha a tela como o usuário olha — texto visível e papel
 * acessível — porque é isso que continua valendo depois de um refactor.
 */
import { describe, it, expect } from 'vitest'
import { renderWithProviders, screen } from '../../test/render'
import RoleBadge from './index'
import { lightTheme } from '../../styles/theme'

describe('<RoleBadge />', () => {
  it('mostra "Administrador" para o papel ADMIN', () => {
    renderWithProviders(<RoleBadge role="ADMIN" />)
    expect(screen.getByText('Administrador')).toBeInTheDocument()
  })

  it('mostra "Proprietário" para o papel OWNER', () => {
    renderWithProviders(<RoleBadge role="OWNER" />)
    expect(screen.getByText('Proprietário')).toBeInTheDocument()
  })

  it('mostra "Jogador" para o papel PLAYER', () => {
    renderWithProviders(<RoleBadge role="PLAYER" />)
    expect(screen.getByText('Jogador')).toBeInTheDocument()
  })

  it('aplica a cor do papel no texto, pelo token do tema', () => {
    renderWithProviders(<RoleBadge role="ADMIN" />)
    expect(screen.getByText('Administrador')).toHaveStyle({ color: lightTheme.colors.warningText })
  })
})
