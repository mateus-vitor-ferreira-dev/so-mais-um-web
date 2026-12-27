import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Pencil } from 'lucide-react'
import { ThemeProvider } from 'styled-components'
import { describe, expect, it, vi } from 'vitest'
import { lightTheme } from '../../styles/theme'
import Botao from '.'

const renderiza = (componente: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{componente}</ThemeProvider>)

describe('Botao', () => {
  it('usa button type="button" por padrão e aceita clique', async () => {
    const aoClicar = vi.fn()
    renderiza(<Botao onClick={aoClicar}>Editar</Botao>)

    const botao = screen.getByRole('button', { name: 'Editar' })
    expect(botao).toHaveAttribute('type', 'button')
    await userEvent.click(botao)
    expect(aoClicar).toHaveBeenCalledOnce()
  })

  it('expõe carregamento e impede segundo disparo', async () => {
    const aoClicar = vi.fn()
    renderiza(<Botao carregando onClick={aoClicar}>Salvar</Botao>)

    const botao = screen.getByRole('button', { name: 'Salvar' })
    expect(botao).toBeDisabled()
    expect(botao).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(botao)
    expect(aoClicar).not.toHaveBeenCalled()
  })

  it('aceita ícone decorativo, variação, tamanho e uso como link', () => {
    renderiza(<Botao as="a" href="/times" tipo="principal" tamanho="pequeno" icone={<Pencil />}>Times</Botao>)

    const link = screen.getByRole('link', { name: 'Times' })
    expect(link).toHaveAttribute('href', '/times')
    expect(link.querySelector('.icone')).toHaveAttribute('aria-hidden', 'true')
  })

  it('alinha e dimensiona também o ícone passado como filho', () => {
    renderiza(<Botao><Pencil /> Editar</Botao>)

    const conteudo = screen.getByRole('button', { name: 'Editar' }).querySelector('span:last-child')
    expect(conteudo).toHaveStyle({ display: 'inline-flex', alignItems: 'center', gap: lightTheme.spacing[2] })
    expect(conteudo?.querySelector('svg')).toHaveStyle({ width: '1.15em', height: '1.15em' })
  })
})
