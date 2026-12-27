import { useState, useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Pause, Play } from 'lucide-react'
import type { CourtType } from '../../types/api'
import { useSports } from '../../hooks/useSports'
import SportIcon from '../SportIcon'
import logoFundoEscuro from '../../assets/logo-so-mais-um.svg'
import logoFundoClaro from '../../assets/logo-so-mais-um-fundo-claro.svg'
import { useThemeMode } from '../../contexts/ThemeContext'
import { useEstatisticas } from '../../hooks/useEstatisticas'
import type { NumerosPublicos } from '../../services/stats'
import {
  Wrapper, LeftPanel, BgImage, BgOverlay,
  PanelContent, Headline,
  StatsLine, StatFact, StatValue, StatLabel,
  ActiveSportRow, ActiveSportName, RotationButton,
  SportButtons, SportButton,
  RightPanel, FormColumn, BrandLogo, Card,
} from './styles'

// Imagens de fundo por modalidade — adicione os arquivos em src/assets/sports/
//
// Todas em WebP e abaixo de 150 kB: eram 4,68 MB em JPG/PNG, com peteca.png
// sozinha em 948 kB e futsal/tenis em 1920x2880 — resolução de retrato grande
// demais para um fundo atrás de overlay escuro. Ver src/assets/orcamento.test.ts,
// que reprova quem passar do teto.
import imgSociety     from '../../assets/sports/society.webp'
import imgCampo       from '../../assets/sports/campo.webp'
import imgFutsal      from '../../assets/sports/futsal.webp'
import imgAreia       from '../../assets/sports/areia.webp'
import imgVolei       from '../../assets/sports/volei.webp'
import imgVoleiAreia  from '../../assets/sports/volei_areia.webp'
import imgHandball    from '../../assets/sports/handball.webp'
import imgPeteca      from '../../assets/sports/peteca.webp'
import imgBeachTennis from '../../assets/sports/beach_tennis.webp'
import imgBasquete    from '../../assets/sports/basquete.webp'
import imgTenis       from '../../assets/sports/tenis.webp'
import imgPoker       from '../../assets/sports/poker.webp'

/** Mapa de id do esporte → imagem de fundo correspondente */
const SPORT_IMAGES: Partial<Record<CourtType, string>> = {
  SOCIETY:      imgSociety,
  CAMPO:        imgCampo,
  FUTSAL:       imgFutsal,
  AREIA:        imgAreia,
  VOLEI:        imgVolei,
  VOLEI_AREIA:  imgVoleiAreia,
  HANDBALL:     imgHandball,
  PETECA:       imgPeteca,
  BEACH_TENNIS: imgBeachTennis,
  BASQUETE:     imgBasquete,
  TENIS:        imgTenis,
  POKER:        imgPoker,
}

/**
 * A ordem da vitrine: as modalidades alternadas, e nunca abrindo no futebol
 * (web#493).
 *
 * A vitrine seguia a ordem do `GET /sports`, que agrupa por família e começa
 * em Society. Então quem chegava para logar via, primeiro, uma foto de futebol
 * e três modalidades de futebol seguidas: a tela contava o Só+1 como
 * app de futebol, o mesmo defeito que a landing#100 tirou da landing.
 *
 * Aqui o futebol entra a cada quatro, entre famílias diferentes. A lista só
 * **ordena**: modalidade que a API não devolve não aparece, e a que ela devolver
 * sem estar aqui entra no fim, em vez de sumir.
 */
const ORDEM_DA_VITRINE: string[] = [
  'BEACH_TENNIS', 'VOLEI_AREIA', 'BASQUETE', 'SOCIETY',
  'AREIA', 'TENIS', 'VOLEI', 'FUTSAL',
  'PETECA', 'HANDBALL', 'POKER', 'CAMPO',
]

// eslint-disable-next-line react-refresh/only-export-components
export function ordenarVitrine<T extends { id: string }>(modalidades: T[]): T[] {
  const posicao = (id: string) => {
    const i = ORDEM_DA_VITRINE.indexOf(id)
    return i === -1 ? ORDEM_DA_VITRINE.length : i
  }
  // `sort` é estável: as que ficam de fora da lista mantêm a ordem da API.
  return [...modalidades].sort((a, b) => posicao(a.id) - posicao(b.id))
}

/** Intervalo de troca automática da foto e da modalidade (ms). */
const INTERVAL = 5000

/** Fato de produto exibido no painel da foto. */
interface Cartao {
  value: string
  label: string
}

/**
 * Fatos de produto, que não dependem de tração.
 *
 * Ficam escritos aqui de propósito: o número de modalidades e a gratuidade
 * para o jogador são decisão do produto, não medição do banco. São eles que
 * seguram a linha de pé enquanto os contadores ainda não sustentam afirmação
 * — mesma escolha da landing, em `StatsSection.tsx`.
 */
const FIXOS: Cartao[] = [
  { value: '12',   label: 'modalidades'             },
  { value: '100%', label: 'gratuito para jogadores' },
]

/** Cabem três fatos na linha; o resto sobra para fora do layout. */
const MAX_CARTOES = 3

/**
 * Quanto cada número precisa valer para entrar na tela.
 *
 * Esconder o zero não bastou (`landing#36`): "2 jogadores na plataforma" é
 * verdade e ainda assim prova o contrário do que a linha se propõe a dizer.
 * Prova social responde "outras pessoas usam isso?" — respondida com 2, ela
 * chama atenção justamente para a falta de tração. Sem o cartão, quem chega
 * não conclui nada; com ele, conclui que ninguém usa.
 *
 * Por cartão porque convencem em escalas diferentes: "3 cidades atendidas" é
 * plausível, "3 jogadores" não é.
 *
 * ⚠️ Estes números são os mesmos de `LIMIARES` em
 * `so-mais-um-landing/src/components/landing/StatsSection.tsx`. É a mesma
 * afirmação, dita ao mesmo visitante, em duas telas do mesmo produto — mudar
 * de um lado sem o outro faz as duas discordarem em público.
 */
const LIMIARES = {
  jogadores:      50,
  matchesAbertas:  5,
  cidades:         3,
  arenas:          3,
}

/**
 * Monta os fatos do painel da foto a partir do que a API devolveu.
 *
 * Isto existe porque até 11/08/2026 os três números eram constantes escritas
 * no código — `847 jogadores online`, `32 jogos hoje`, `12 cidades` — contra
 * `2 / 0 / 0` reais no banco (#234). É afirmação pública sobre tração, feita
 * em produção a todo visitante não autenticado, e uma ordem de grandeza fora.
 *
 * Duas regras vieram junto:
 *
 * 1. **Rótulo diz o que o dado é.** A rota conta jogadores *cadastrados* e
 *    partidas *abertas*; não existe presença nem recorte de "hoje". Trocar só o
 *    número e manter "online"/"hoje" trocaria uma mentira por outra.
 * 2. **Fato que não sustenta a afirmação some.** Abaixo do `LIMIARES` ou com
 *    a API fora do ar, ele não aparece — nunca um `0`, nunca um número que
 *    prova o contrário, nunca um valor inventado.
 */
function montarCartoes(numeros: NumerosPublicos | null): Cartao[] {
  const doDado = !numeros
    ? []
    : [
        { valor: numeros.jogadores,      minimo: LIMIARES.jogadores,      label: 'jogadores na plataforma' },
        { valor: numeros.matchesAbertas, minimo: LIMIARES.matchesAbertas, label: 'partidas abertas'        },
        { valor: numeros.arenas,         minimo: LIMIARES.arenas,         label: 'arenas parceiras'        },
        { valor: numeros.cidades,        minimo: LIMIARES.cidades,        label: 'cidades atendidas'       },
      ]
        .filter((cartao) => cartao.valor >= cartao.minimo)
        .map((cartao) => ({ value: String(cartao.valor), label: cartao.label }))

  return [...doDado, ...FIXOS].slice(0, MAX_CARTOES)
}

function prefereMovimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Layout split-screen para as telas de autenticação.
 *
 * Painel da foto:
 *  - Carrossel de imagens de fundo com crossfade suave (2 camadas alternadas).
 *  - Modalidades em botões circulares e troca automática controlável.
 *  - Fatos da plataforma em uma linha simples.
 *
 * Painel do formulário:
 *  - Marca e card com o conteúdo passado via `children`.
 *
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const { sports: catalogo } = useSports()
  const sports = useMemo(() => ordenarVitrine(catalogo), [catalogo])
  const { numeros } = useEstatisticas()
  const { isDark } = useThemeMode()

  const stats = useMemo(() => montarCartoes(numeros), [numeros])

  /** Índice da modalidade que define a foto e o estado dos botões. */
  const [activeIdx, setActiveIdx] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefereMovimentoReduzido)

  /**
   * Duas camadas de imagem de fundo (A e B) que se alternam para criar
   * o efeito de crossfade: enquanto uma aparece (front), a outra carrega
   * a próxima imagem por baixo.
   */
  interface Layers {
    a: string | null
    b: string | null
    front: 'a' | 'b'
  }
  const [layers, setLayers] = useState<Layers>({ a: null, b: null, front: 'a' })

  /** Controla se o crossfade já foi aplicado para o índice atual */
  const prevIdxRef = useRef(-1)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  // Avança automaticamente, exceto quando a pessoa pausa ou reduz movimento.
  useEffect(() => {
    if (!sports.length || isPaused || reducedMotion) return
    const t = setInterval(() => setActiveIdx((i) => (i + 1) % sports.length), INTERVAL)
    return () => clearInterval(t)
  }, [isPaused, reducedMotion, sports.length])

  // Atualiza as camadas de crossfade quando o esporte ativo muda
  useEffect(() => {
    if (!sports.length) return
    const sport  = sports[activeIdx]
    const imgUrl = sport ? (SPORT_IMAGES[sport.id] ?? null) : null
    if (prevIdxRef.current === activeIdx) return
    prevIdxRef.current = activeIdx

    setLayers((prev) => {
      // Carrega a nova imagem na camada que está atrás e traz ela para frente
      if (prev.front === 'a') return { a: prev.a, b: imgUrl, front: 'b' }
      return { a: imgUrl, b: prev.b, front: 'a' }
    })
  }, [activeIdx, sports])

  // Inicializa o fundo com a primeira imagem ao carregar os esportes
  useEffect(() => {
    if (!sports.length) return
    const first = sports[0]
    const url   = first ? (SPORT_IMAGES[first.id] ?? null) : null
    setLayers({ a: url, b: null, front: 'a' })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sports.length])

  const activeSport = sports[activeIdx]

  function selectSport(index: number) {
    setActiveIdx(index)
    setIsPaused(true)
  }

  return (
    <Wrapper>
      <LeftPanel>
        {/* Crossfade — camada A (fica na frente quando front === 'a') */}
        <BgImage $url={layers.a} $visible={layers.front === 'a'} />
        {/* Crossfade — camada B */}
        <BgImage $url={layers.b} $visible={layers.front === 'b'} />
        {/* Overlay escuro para garantir legibilidade do texto */}
        <BgOverlay />

        <PanelContent>
          <Headline>Encontre sua partida.<br />Agora mesmo.</Headline>

          <StatsLine aria-label="Fatos sobre o Só+1">
            {stats.map((s) => (
              <StatFact key={s.label}>
                <StatValue>{s.value}</StatValue>
                {' '}
                <StatLabel>{s.label}</StatLabel>
              </StatFact>
            ))}
          </StatsLine>

          {activeSport && (
            <>
              <ActiveSportRow>
                <ActiveSportName>{activeSport.label}</ActiveSportName>
                <RotationButton
                  type="button"
                  onClick={() => setIsPaused((paused) => !paused)}
                  aria-label={isPaused ? 'Retomar troca automática' : 'Pausar troca automática'}
                >
                  {isPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                </RotationButton>
              </ActiveSportRow>

              <SportButtons aria-label="Escolha uma modalidade">
                {sports.map((sport, index) => {
                  const isActive = index === activeIdx
                  return (
                    <SportButton
                      key={sport.id}
                      type="button"
                      $active={isActive}
                      aria-label={sport.label}
                      aria-pressed={isActive}
                      onClick={() => selectSport(index)}
                    >
                      <SportIcon icon={sport.icon} fallback={sport.iconFallback} />
                    </SportButton>
                  )
                })}
              </SportButtons>
            </>
          )}
        </PanelContent>
      </LeftPanel>

      <RightPanel>
        <FormColumn>
          <BrandLogo src={isDark ? logoFundoEscuro : logoFundoClaro} alt="Só+1" />
          <Card>{children}</Card>
        </FormColumn>
      </RightPanel>
    </Wrapper>
  )
}
