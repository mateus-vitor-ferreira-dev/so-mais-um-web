import { useId } from 'react'
import { LayoutGrid } from 'lucide-react'
import { DESENHOS, GENERICO, type Id } from './desenhos'

interface SportIconProps {
  icon: string
  /**
   * Mantido por compatibilidade com o contrato da api. A interface usa sempre
   * o SVG; em lugares que aceitam apenas texto, aparece somente o nome.
   */
  fallback?: string | null
  title?: string
}

/**
 * Os `icon` que não são uma modalidade: o grupo "futebol" tem a bola do society,
 * e o "todos" das abas do Início é a grade, e não uma bola a mais.
 */
const APELIDOS: Record<string, string> = {
  futebol: 'society',
}

/**
 * O desenho da modalidade, do tamanho do texto em volta (`1em`).
 *
 * As modalidades usam o conjunto de traços aprovado (ver `desenhos.tsx`). Um
 * `icon` novo vira um desenho genérico neutro, e não um buraco no cartão.
 */
export default function SportIcon({ icon, title }: SportIconProps) {
  // O `useId` pode conter caracteres inadequados em `url(#…)`. Cada instância
  // precisa de ids próprios para as máscaras dos desenhos sobrepostos.
  const base = `modalidade-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const desenho = icon === 'todos'
    ? <LayoutGrid width="1em" height="1em" strokeWidth={1.6} aria-hidden="true" focusable="false" data-modalidade="todos" />
    : (() => {
        const d = DESENHOS[APELIDOS[icon] ?? icon] ?? GENERICO
        const id: Id = (nome) => `${base}-${nome}`
        return (
          <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            data-modalidade={icon}
          >
            {d.conteudo(id)}
          </svg>
        )
      })()

  return title ? <span role="img" title={title} aria-label={title}>{desenho}</span> : desenho
}
