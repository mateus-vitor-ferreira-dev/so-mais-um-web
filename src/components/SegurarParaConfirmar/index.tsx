import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { BotaoDeSegurar, Dica, LeitorDeTela, Vaga } from './styles'

const TEMPO_DE_SEGURAR = 1000
const TEMPO_DA_CONFIRMACAO_ALTERNATIVA = 6000
const TEMPO_DO_SUCESSO = 900

type Estado = 'normal' | 'segurando' | 'enviando' | 'feito' | 'confirmar'

export interface SegurarParaConfirmarProps {
  rotulo: string
  nomeDoQueAfeta: string
  onConfirm: () => Promise<void>
  aoConcluir: () => void
  disabled?: boolean
}

export default function SegurarParaConfirmar({
  rotulo,
  nomeDoQueAfeta,
  onConfirm,
  aoConcluir,
  disabled = false,
}: SegurarParaConfirmarProps) {
  const dicaId = `${useId()}-dica`
  const [estado, setEstado] = useState<Estado>('normal')
  const [dica, setDica] = useState('')
  const [anuncio, setAnuncio] = useState('')
  const [largura, setLargura] = useState<number>()
  const botaoRef = useRef<HTMLButtonElement>(null)
  const timerSegurar = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const timerConfirmacao = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const timerConclusao = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const montado = useRef(true)
  const estadoRef = useRef(estado)

  const mudarEstado = useCallback((proximo: Estado) => {
    estadoRef.current = proximo
    setEstado(proximo)
  }, [])
  const ocupado = estado === 'enviando' || estado === 'feito'

  const limparTimer = (timer: React.MutableRefObject<ReturnType<typeof setTimeout> | undefined>) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = undefined
  }

  const executar = useCallback(async () => {
    if (disabled || estadoRef.current === 'enviando' || estadoRef.current === 'feito') return
    limparTimer(timerSegurar)
    limparTimer(timerConfirmacao)
    setDica('')
    mudarEstado('enviando')
    try {
      await onConfirm()
      if (!montado.current) return
      mudarEstado('feito')
      setAnuncio(`${nomeDoQueAfeta}: ação concluída com sucesso.`)
      timerConclusao.current = setTimeout(() => {
        if (montado.current) aoConcluir()
      }, TEMPO_DO_SUCESSO)
    } catch {
      if (!montado.current) return
      mudarEstado('normal')
      setAnuncio(`${nomeDoQueAfeta}: não foi possível concluir a ação.`)
    }
  }, [aoConcluir, disabled, mudarEstado, nomeDoQueAfeta, onConfirm])

  const comecar = useCallback(() => {
    if (disabled || estadoRef.current !== 'normal') return
    setDica('')
    mudarEstado('segurando')
    timerSegurar.current = setTimeout(() => { void executar() }, TEMPO_DE_SEGURAR)
  }, [disabled, executar, mudarEstado])

  const cancelar = useCallback(() => {
    if (estadoRef.current !== 'segurando') return
    limparTimer(timerSegurar)
    mudarEstado('normal')
    setDica('Segure o botão até encher.')
  }, [mudarEstado])

  useLayoutEffect(() => {
    const medida = botaoRef.current?.getBoundingClientRect().width ?? 0
    if (medida > 0) setLargura(medida)
  }, [])

  useEffect(() => () => {
    montado.current = false
    limparTimer(timerSegurar)
    limparTimer(timerConfirmacao)
    limparTimer(timerConclusao)
  }, [])

  const rotuloVisivel = estado === 'confirmar'
    ? 'Confirmar'
    : estado === 'enviando'
      ? 'Aguarde…'
      : rotulo

  return (
    <span data-segurar-para-confirmar="">
      <Vaga $largura={largura}>
        <BotaoDeSegurar
          ref={botaoRef}
          type="button"
          data-estado={estado}
          disabled={disabled}
          aria-disabled={ocupado || undefined}
          aria-busy={estado === 'enviando' || undefined}
          aria-label={estado === 'confirmar' ? `Confirmar: ${rotulo} ${nomeDoQueAfeta}` : `${rotulo} ${nomeDoQueAfeta}`}
          aria-describedby={dica ? dicaId : undefined}
          onPointerDown={(evento) => { if (evento.button === 0) comecar() }}
          onPointerUp={cancelar}
          onPointerLeave={cancelar}
          onPointerCancel={cancelar}
          onBlur={cancelar}
          onContextMenu={(evento) => evento.preventDefault()}
          onKeyDown={(evento) => {
            if (evento.key !== ' ' && evento.key !== 'Enter') return
            evento.preventDefault()
            if (!evento.repeat) comecar()
          }}
          onKeyUp={(evento) => {
            if (evento.key !== ' ' && evento.key !== 'Enter') return
            evento.preventDefault()
            cancelar()
          }}
          onClick={(evento) => {
            evento.stopPropagation()
            if (evento.detail !== 0 || disabled || ocupado) return
            if (estadoRef.current === 'confirmar') {
              void executar()
              return
            }
            if (estadoRef.current !== 'normal') return
            mudarEstado('confirmar')
            setAnuncio(`Ative de novo para ${rotulo.toLocaleLowerCase('pt-BR')} ${nomeDoQueAfeta}.`)
            timerConfirmacao.current = setTimeout(() => {
              if (montado.current && estadoRef.current === 'confirmar') mudarEstado('normal')
            }, TEMPO_DA_CONFIRMACAO_ALTERNATIVA)
          }}
        >
          <span className="base">{rotuloVisivel}</span>
          <span className="preenchimento" aria-hidden="true">
            <span className="rotulo">{rotuloVisivel}</span>
            <Check className="ok" />
          </span>
        </BotaoDeSegurar>
      </Vaga>
      <Dica id={dicaId} aria-live="polite">{dica}</Dica>
      <LeitorDeTela role="status" aria-live="polite" aria-atomic="true">{anuncio}</LeitorDeTela>
    </span>
  )
}
