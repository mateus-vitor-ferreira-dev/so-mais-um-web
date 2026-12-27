import { act, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lightTheme } from '../../styles/theme'
import SegurarParaConfirmar from '.'

function renderiza(onConfirm = vi.fn().mockResolvedValue(undefined), aoConcluir = vi.fn()) {
  const resultado = render(
    <ThemeProvider theme={lightTheme}>
      <SegurarParaConfirmar
        rotulo="Excluir"
        nomeDoQueAfeta="quadra Areia 1"
        onConfirm={onConfirm}
        aoConcluir={aoConcluir}
      />
    </ThemeProvider>,
  )
  return { ...resultado, onConfirm, aoConcluir, botao: screen.getByRole('button', { name: /Excluir quadra Areia 1/i }) }
}

describe('SegurarParaConfirmar', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('toque curto cancela e ensina a segurar', () => {
    const { botao, onConfirm } = renderiza()
    fireEvent.pointerDown(botao, { button: 0 })
    act(() => vi.advanceTimersByTime(300))
    fireEvent.pointerUp(botao)

    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByText('Segure o botão até encher.')).toBeInTheDocument()
  })

  it.each(['pointerLeave', 'pointerCancel', 'blur'] as const)('%s antes de um segundo cancela', (evento) => {
    const { botao, onConfirm } = renderiza()
    fireEvent.pointerDown(botao, { button: 0 })
    fireEvent[evento](botao)
    act(() => vi.advanceTimersByTime(1000))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('só o botão principal do ponteiro inicia e o menu de contexto é bloqueado', () => {
    const { botao, onConfirm } = renderiza()
    fireEvent.pointerDown(botao, { button: 2 })
    act(() => vi.advanceTimersByTime(1000))
    expect(onConfirm).not.toHaveBeenCalled()
    expect(fireEvent.contextMenu(botao)).toBe(false)
  })

  it('segurar por um segundo confirma uma vez e aguarda a promessa', async () => {
    let resolver!: () => void
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => { resolver = resolve }))
    const { botao } = renderiza(onConfirm)

    fireEvent.pointerDown(botao, { button: 0 })
    await act(async () => vi.advanceTimersByTime(1000))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(botao).toHaveAttribute('aria-busy', 'true')

    fireEvent.pointerDown(botao, { button: 0 })
    await act(async () => vi.advanceTimersByTime(1000))
    expect(onConfirm).toHaveBeenCalledOnce()

    await act(async () => resolver())
    expect(botao).toHaveAttribute('data-estado', 'feito')
  })

  it('Espaço e Enter podem ser segurados, mas repetição não reinicia o tempo', async () => {
    const { botao, onConfirm } = renderiza()
    fireEvent.keyDown(botao, { key: ' ', repeat: false })
    act(() => vi.advanceTimersByTime(600))
    fireEvent.keyDown(botao, { key: ' ', repeat: true })
    await act(async () => vi.advanceTimersByTime(400))
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('clique assistivo sem apertar exige duas ativações e expira em seis segundos', async () => {
    const { botao, onConfirm } = renderiza()
    fireEvent.click(botao, { detail: 0 })
    expect(screen.getByRole('button', { name: /Confirmar: Excluir quadra/i })).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(6000))
    expect(screen.getByRole('button', { name: /Excluir quadra/i })).toBeInTheDocument()

    fireEvent.click(botao, { detail: 0 })
    await act(async () => fireEvent.click(botao, { detail: 0 }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('mostra o sucesso antes de chamar aoConcluir e anuncia o resultado', async () => {
    const aoConcluir = vi.fn()
    const { botao } = renderiza(undefined, aoConcluir)
    fireEvent.pointerDown(botao, { button: 0 })
    await act(async () => vi.advanceTimersByTime(1000))

    expect(botao).toHaveAttribute('data-estado', 'feito')
    expect(screen.getByRole('status')).toHaveTextContent(/sucesso/i)
    expect(aoConcluir).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(899))
    expect(aoConcluir).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(aoConcluir).toHaveBeenCalledOnce()
  })

  it('falha volta ao normal e não chama aoConcluir', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('api'))
    const { botao, aoConcluir } = renderiza(onConfirm)
    fireEvent.pointerDown(botao, { button: 0 })
    await act(async () => vi.advanceTimersByTime(1000))

    expect(botao).toHaveAttribute('data-estado', 'normal')
    expect(screen.getByRole('status')).toHaveTextContent(/não foi possível/i)
    expect(aoConcluir).not.toHaveBeenCalled()
  })

  it('desmontar antes do tempo cancela', () => {
    const { botao, onConfirm, unmount } = renderiza()
    fireEvent.pointerDown(botao, { button: 0 })
    unmount()
    act(() => vi.advanceTimersByTime(1000))
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
