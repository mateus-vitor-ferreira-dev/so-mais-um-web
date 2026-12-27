import { forwardRef, type ButtonHTMLAttributes, type ElementType, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Base, type TamanhoDoBotao, type TipoDoBotao } from './styles'

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tipo?: TipoDoBotao
  tamanho?: TamanhoDoBotao
  icone?: ReactNode
  carregando?: boolean
  as?: ElementType
  forwardedAs?: ElementType
  href?: string
  to?: string
}

const Botao = forwardRef<HTMLButtonElement, BotaoProps>(function Botao({
  tipo = 'secundario',
  tamanho = 'normal',
  icone,
  carregando = false,
  disabled,
  type = 'button',
  as,
  forwardedAs,
  children,
  ...props
}, ref) {
  const componente = forwardedAs ?? as

  return (
    <Base
      ref={ref}
      as={componente}
      $tipo={tipo}
      $tamanho={tamanho}
      type={componente ? undefined : type}
      disabled={componente ? undefined : disabled || carregando}
      aria-disabled={componente && (disabled || carregando) ? true : undefined}
      aria-busy={carregando || undefined}
      {...props}
    >
      {carregando
        ? <span className="icone" aria-hidden="true"><LoaderCircle className="girando" /></span>
        : icone && <span className="icone" aria-hidden="true">{icone}</span>}
      <span>{children}</span>
    </Base>
  )
})

export default Botao
