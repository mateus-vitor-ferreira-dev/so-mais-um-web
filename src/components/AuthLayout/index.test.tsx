/**
 * Os números do painel esquerdo são afirmação pública sobre tração, feita em
 * produção às quatro rotas de autenticação e à raiz. Até a #234 eram
 * constantes escritas no código — "847 jogadores online" contra 2 no banco.
 *
 * O que este teste protege é a regra que substituiu isso: número na tela vem
 * do banco, e cartão que não sustenta a afirmação que faz não aparece — nunca
 * um zero, nunca um valor inventado, nunca um número que prova o contrário.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, fireEvent, renderWithProviders, screen, waitFor } from '../../test/render'
import { erroDaApi } from '../../test/factories'
import type { Sport } from '../../types/api'
import AuthLayout, { ordenarVitrine } from './index'

vi.mock('../../services/stats')
vi.mock('../../services/sports')
import { getPublicStats } from '../../services/stats'
import { getSports } from '../../services/sports'

const buscaNumeros = vi.mocked(getPublicStats)
const buscaModalidades = vi.mocked(getSports)

/** Base confortavelmente acima de todos os limiares — ver LIMIARES no index. */
const NUMEROS = { jogadores: 128, matchesAbertas: 9, cidades: 4, arenas: 26 }

beforeEach(() => {
  vi.clearAllMocks()
  // A vitrine de modalidades não é o assunto aqui: o catálogo local do useSports
  // sustenta o componente sem que cada caso precise montá-lo.
  buscaModalidades.mockResolvedValue([])
})

function renderiza() {
  return renderWithProviders(<AuthLayout><p>formulário</p></AuthLayout>)
}

describe('<AuthLayout /> — números do painel', () => {
  it('mostra os números que a API devolveu, com o rótulo do dado que ela conta', async () => {
    buscaNumeros.mockResolvedValue(NUMEROS)

    renderiza()

    await waitFor(() => expect(screen.getByText('128')).toBeInTheDocument())
    expect(screen.getByText('jogadores na plataforma')).toBeInTheDocument()
    expect(screen.getByText('partidas abertas')).toBeInTheDocument()
    // "online" e "hoje" prometiam presença e recorte de dia, que a rota não
    // tem. O rótulo agora diz o que o número de fato é.
    expect(screen.queryByText('jogadores online')).not.toBeInTheDocument()
    expect(screen.queryByText('jogos hoje')).not.toBeInTheDocument()
  })

  it('nunca exibe os números fixos que estavam em produção', async () => {
    buscaNumeros.mockResolvedValue(NUMEROS)

    renderiza()

    await waitFor(() => expect(screen.getByText('128')).toBeInTheDocument())
    expect(screen.queryByText('847')).not.toBeInTheDocument()
    expect(screen.queryByText('32')).not.toBeInTheDocument()
  })

  it('cabem três cartões: o dado enche a linha e os fixos ficam de fora', async () => {
    buscaNumeros.mockResolvedValue(NUMEROS)

    renderiza()

    await waitFor(() => expect(screen.getByText('128')).toBeInTheDocument())
    expect(screen.getByText('partidas abertas')).toBeInTheDocument()
    expect(screen.getByText('arenas parceiras')).toBeInTheDocument()
    // Quarto do dado e os fixos não cabem — a linha tem três lugares.
    expect(screen.queryByText('cidades atendidas')).not.toBeInTheDocument()
    expect(screen.queryByText('modalidades')).not.toBeInTheDocument()
  })

  it('com a API fora do ar, sobram só os fatos de produto', async () => {
    buscaNumeros.mockRejectedValue(erroDaApi('fora do ar', 503))

    renderiza()

    await waitFor(() => expect(screen.getByText('modalidades')).toBeInTheDocument())
    expect(screen.getByText('gratuito para jogadores')).toBeInTheDocument()
    expect(screen.queryByText('jogadores na plataforma')).not.toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })
})

/**
 * Os limiares vieram da `landing#36` e valem nas duas telas: esconder só o
 * zero deixava passar "2 jogadores na plataforma", que é verdade e prova o
 * contrário do que a linha se propõe a dizer.
 */
describe('<AuthLayout /> — limiar por cartão', () => {
  it('esconde o cartão do número que não sustenta a afirmação', async () => {
    // 49 jogadores é mais que zero e ainda assim não é prova social.
    buscaNumeros.mockResolvedValue({ ...NUMEROS, jogadores: 49 })

    renderiza()

    await waitFor(() => expect(screen.getByText('partidas abertas')).toBeInTheDocument())
    expect(screen.queryByText('jogadores na plataforma')).not.toBeInTheDocument()
    expect(screen.queryByText('49')).not.toBeInTheDocument()
  })

  it('o número igual ao limiar entra — o corte é "abaixo", não "até"', async () => {
    buscaNumeros.mockResolvedValue({ jogadores: 50, matchesAbertas: 5, cidades: 3, arenas: 3 })

    renderiza()

    await waitFor(() => expect(screen.getByText('50')).toBeInTheDocument())
    expect(screen.getByText('jogadores na plataforma')).toBeInTheDocument()
    expect(screen.getByText('partidas abertas')).toBeInTheDocument()
  })

  it('cada cartão tem o seu limiar: 4 cidades passa, 4 jogadores não', async () => {
    buscaNumeros.mockResolvedValue({ jogadores: 4, matchesAbertas: 0, cidades: 4, arenas: 0 })

    renderiza()

    await waitFor(() => expect(screen.getByText('cidades atendidas')).toBeInTheDocument())
    expect(screen.queryByText('jogadores na plataforma')).not.toBeInTheDocument()
  })

  it('com o dado que a produção devolve hoje, a linha fica só com os fatos de produto', async () => {
    buscaNumeros.mockResolvedValue({ jogadores: 2, matchesAbertas: 0, cidades: 0, arenas: 0 })

    renderiza()

    await waitFor(() => expect(screen.getByText('modalidades')).toBeInTheDocument())
    expect(screen.getByText('gratuito para jogadores')).toBeInTheDocument()
    expect(screen.queryByText('jogadores na plataforma')).not.toBeInTheDocument()
    expect(screen.queryByText('2')).not.toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })
})

/**
 * Catálogo controlado para os testes da vitrine e da ordem. As descrições
 * continuam no contrato da API, mas a nova interface mostra somente o nome e
 * o ícone de cada modalidade.
 */
function criaModalidade(over: Partial<Sport> & Pick<Sport, 'id' | 'label'>): Sport {
  return {
    icon: '⚽',
    description: 'Descrição curta',
    group: 'FUTEBOL',
    groupLabel: 'Futebol',
    groupIcon: '⚽',
    groupOrder: 1,
    ...over,
  } as Sport
}

function modalidades(descricao = (label: string) => `Descrição de ${label}`): Sport[] {
  return [
    { id: 'CAMPO',  label: 'Futebol de Campo' },
    { id: 'FUTSAL', label: 'Futsal' },
    { id: 'AREIA',  label: 'Futevôlei' },
    { id: 'VOLEI',  label: 'Vôlei' },
    { id: 'PETECA', label: 'Peteca' },
  ].map((m) => criaModalidade({ ...m, description: descricao(m.label) } as Partial<Sport> & Pick<Sport, 'id' | 'label'>))
}

/** Renderiza e só devolve quando a vitrine já está montada com o dado da API. */
async function renderizaVitrine(lista: Sport[]) {
  buscaModalidades.mockResolvedValue(lista)
  const resultado = renderiza()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Futevôlei' })).toHaveAttribute('aria-pressed', 'true'))
  return resultado
}

describe('<AuthLayout /> — vitrine de modalidades', () => {
  beforeEach(() => {
    buscaNumeros.mockResolvedValue(NUMEROS)
  })

  it('mostra a logo oficial acima do formulário', () => {
    renderiza()

    expect(screen.getByRole('img', { name: 'Só+1' })).toBeInTheDocument()
  })

  it('clicar numa modalidade a ativa e para a troca automática', () => {
    vi.useFakeTimers()
    try {
      renderiza()

      const volei = screen.getByRole('button', { name: 'Vôlei' })
      fireEvent.click(volei)

      expect(volei).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('button', { name: 'Retomar troca automática' })).toBeInTheDocument()

      act(() => vi.advanceTimersByTime(10_000))
      expect(volei).toHaveAttribute('aria-pressed', 'true')
    } finally {
      vi.useRealTimers()
    }
  })

  it('permite pausar e retomar a troca automática', () => {
    vi.useFakeTimers()
    try {
      renderiza()

      const beachTennis = screen.getByRole('button', { name: 'Beach Tennis' })
      fireEvent.click(screen.getByRole('button', { name: 'Pausar troca automática' }))
      act(() => vi.advanceTimersByTime(5_000))
      expect(beachTennis).toHaveAttribute('aria-pressed', 'true')

      fireEvent.click(screen.getByRole('button', { name: 'Retomar troca automática' }))
      act(() => vi.advanceTimersByTime(5_000))
      expect(screen.getByRole('button', { name: 'Vôlei de Areia' })).toHaveAttribute('aria-pressed', 'true')
    } finally {
      vi.useRealTimers()
    }
  })

  it('com movimento reduzido não troca sozinho', () => {
    const matchMediaOriginal = window.matchMedia
    window.matchMedia = ((query: string) => ({
      ...matchMediaOriginal(query),
      matches: query === '(prefers-reduced-motion: reduce)',
    })) as typeof window.matchMedia
    vi.useFakeTimers()
    try {
      renderiza()

      const beachTennis = screen.getByRole('button', { name: 'Beach Tennis' })
      act(() => vi.advanceTimersByTime(10_000))
      expect(beachTennis).toHaveAttribute('aria-pressed', 'true')
    } finally {
      vi.useRealTimers()
      window.matchMedia = matchMediaOriginal
    }
  })
})

/**
 * A vitrine abria em Society, com a foto de futebol atrás, e as três
 * modalidades de futebol vinham seguidas (web#493).
 */
describe('<AuthLayout /> — a ordem da vitrine', () => {
  const API = ['SOCIETY', 'CAMPO', 'FUTSAL', 'AREIA', 'VOLEI', 'VOLEI_AREIA', 'HANDBALL', 'PETECA', 'BEACH_TENNIS', 'BASQUETE', 'TENIS', 'POKER']
  const FUTEBOL = ['SOCIETY', 'CAMPO', 'FUTSAL']

  it('não abre no futebol, e nunca põe duas de futebol seguidas', () => {
    const ordem = ordenarVitrine(API.map((id) => ({ id }))).map((m) => m.id)

    expect(FUTEBOL).not.toContain(ordem[0])
    // A troca é circular: o último volta ao primeiro.
    ordem.forEach((id, i) => {
      const proximo = ordem[(i + 1) % ordem.length]!
      expect(FUTEBOL.includes(id) && FUTEBOL.includes(proximo)).toBe(false)
    })
  })

  it('só ordena: não inventa modalidade, e a que a lista não conhece entra no fim', () => {
    const ordem = ordenarVitrine([{ id: 'SURF' }, { id: 'SOCIETY' }, { id: 'BEACH_TENNIS' }]).map((m) => m.id)

    expect(ordem).toEqual(['BEACH_TENNIS', 'SOCIETY', 'SURF'])
  })

  it('abre na primeira modalidade da vitrine', async () => {
    buscaNumeros.mockResolvedValue(NUMEROS)
    await renderizaVitrine(modalidades())

    // Das cinco da lista de teste, a vitrine põe Futevôlei primeiro.
    expect(screen.getByRole('button', { name: 'Futevôlei' })).toHaveAttribute('aria-pressed', 'true')
  })
})
