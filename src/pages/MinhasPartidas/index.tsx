import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { SkeletonCard } from '../../components/Skeleton'
import { Copy, Plus, Shuffle, Flag, CheckSquare, ShieldCheck } from 'lucide-react'
import CartaoDePartida from '../../components/CartaoDePartida'
import { playerService } from '../../services/playerService'
import { chaves } from '../../lib/queryClient'
import { Grid } from '../QueroJogar/styles'
import { AcoesDoStatus, SeloDeStatus } from './styles'
import { mensagemDeErro } from '../../utils/apiError'
import type {
  Participation,
  Partida,
} from '../../types/api'
import { SorteioDeTimes } from '../../components/SorteioDeTimes'
import { ConfirmacaoDePresencas } from '../../components/ConfirmacaoDePresencas'
import { RegrasDaPartida } from '../../components/RegrasDaPartida'
import { MarcaDeVisibilidade } from '../../components/MarcaDeVisibilidade'
import { SortearBtn } from '../../components/SorteioDeTimes/styles'
import {
  Container, CreateButton, Tabs, Tab, PixBox,
} from './styles'
import EmptyState from '../../components/EmptyState'
import { rotuloDoStatus } from '../../constants/statusDaPartida'
import { PageActions, usePageHeader } from '../../components/DashboardLayout/pageHeader'
import Botao from '../../components/Botao'
import SegurarParaConfirmar from '../../components/SegurarParaConfirmar'

/**
 * O que cada aba diz quando não há nada, e para onde ela manda (#379).
 *
 * **Os dois destinos são diferentes de propósito.** Quem não está em partida
 * nenhuma quer **achar** uma; quem nunca criou quer **abrir** uma. Mandar os
 * dois para o mesmo lugar desperdiçaria metade do estado vazio.
 *
 * O parágrafo do meio não é enfeite — é ele que separa um vazio que **convida**
 * de um que só **informa**, e é o que o `/times` já faz.
 */
const VAZIO_POR_ABA = {
  participating: {
    titulo: 'Você ainda não entrou em uma partida',
    texto: 'Encontre uma partida com vaga e entre no jogo.',
    botao: 'Quero Jogar',
    destino: '/quero-jogar',
  },
  created: {
    titulo: 'Você ainda não criou uma partida',
    texto: 'Escolha quadra, horário e vagas para abrir o jogo.',
    botao: 'Criar Partida',
    destino: '/criar-partida',
  },
} as const

type AbaDePartidas = keyof typeof VAZIO_POR_ABA

const partidaDe = (item: Partida | Participation) =>
  ('match' in item && item.match ? item.match : item) as Partida

// A partida que ninguém finalizou também já passou: sem olhar a hora, ela ficaria no topo para sempre.
const encerrada = (partida: Partida) =>
  partida.status === 'FINISHED' || partida.status === 'CANCELLED' || new Date(partida.endsAt).getTime() < Date.now()

/** O próximo jogo primeiro; as que já passaram vão para o fim, da mais recente para a mais antiga. */
function emOrdemDeJogo(a: Partida, b: Partida) {
  if (encerrada(a) !== encerrada(b)) return encerrada(a) ? 1 : -1
  const diferenca = new Date(a.date).getTime() - new Date(b.date).getTime()
  return encerrada(a) ? -diferenca : diferenca
}

export default function MinhasPartidas() {
  usePageHeader('Minhas Partidas', 'Onde você joga e o que criou.')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  // Tipada pelas chaves do `VAZIO_POR_ABA`: as duas abas e o texto de vazio de
  // cada uma passam a ser a mesma lista, e uma aba nova sem vazio não compila.
  const [activeTab, setActiveTab] = useState<AbaDePartidas>('participating')
  const abaCriadas = useRef<HTMLButtonElement>(null)
  // Sorteio — a partida aberta no modal. O resto do estado (quantidade,
  // resultado, carregando) vive dentro do SorteioDeTimes.
  const [drawEvent, setDrawEvent] = useState<Partida | null>(null)

  // Presença
  const [attendanceEvent, setAttendanceEvent]           = useState<Partida | null>(null)

  // Regras de acesso da partida já criada (#228)
  const [regrasEvent, setRegrasEvent] = useState<Partida | null>(null)

  // A criação mora só em /criar-partida. Este endereço abria um modal que
  // repetia a tela com regras diferentes; link antigo segue funcionando.
  useEffect(() => {
    if (searchParams.get('action') === 'criar') navigate('/criar-partida', { replace: true })
  }, [searchParams, navigate])

  /**
   * A aba "participating" devolve Participation[] (com a partida aninhada) e a
   * "created" devolve Partida[]. Cada aba tem a própria entrada de cache, então
   * alternar entre elas ida e volta não refaz a busca.
   */
  const { data: events = [], isPending: loading } = useQuery<Array<Partida | Participation>>({
    queryKey: activeTab === 'participating' ? chaves.eventos.participando() : chaves.eventos.criados(),
    queryFn: async () => {
      const res = activeTab === 'participating'
        ? await playerService.getMyParticipatingEvents()
        : await playerService.getMyCreatedEvents()
      return res.data || []
    },
  })

  /** Invalida as duas abas: criar ou alterar partida mexe nas duas listas. */
  const invalidarPartidas = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['eventos'] })
  }, [queryClient])

  const copyPix = (key: string) => {
    navigator.clipboard.writeText(key)
    toast.success('Chave Pix copiada.')
  }


  const finalizarPartida = async (ev: Partida) => {
    if (!window.confirm('Finalizar esta partida?')) return
    try {
      await playerService.updateEventStatus(ev.courtId, ev.id, 'FINISHED')
      toast.success('Partida finalizada.')
      invalidarPartidas()
    } catch (error) {
      toast.error(mensagemDeErro(error, 'Erro ao atualizar status.'))
    }
  }

  const cancelarPartida = async (ev: Partida) => {
    try {
      await playerService.updateEventStatus(ev.courtId, ev.id, 'CANCELLED')
    } catch (error) {
      toast.error(mensagemDeErro(error, 'Erro ao cancelar partida.'))
      throw error
    }
  }

  const concluirCancelamento = () => {
    invalidarPartidas()
    requestAnimationFrame(() => abaCriadas.current?.focus())
  }

  const vazioDaAba = VAZIO_POR_ABA[activeTab]

  return (
    <>
      <Container>
        {/*
          Leva ao assistente, e não ao modal daqui: lá a escolha da quadra é
          estreitada por modalidade e estabelecimento antes de chegar na quadra,
          enquanto o modal despeja o `GET /courts` inteiro num `select` só. Ver #268.
        */}
        <PageActions>
          <CreateButton onClick={() => navigate('/criar-partida')}>
            <Plus size={18} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
            Criar partida
          </CreateButton>
        </PageActions>

        <Tabs>
          <Tab $active={activeTab === 'participating'} onClick={() => setActiveTab('participating')}>
            Participando
          </Tab>
          <Tab ref={abaCriadas} $active={activeTab === 'created'} onClick={() => setActiveTab('created')}>
            Criadas por mim
          </Tab>
        </Tabs>

        {/*
          Três estados, e não dois: carregando, vazio e lista.

          O vazio só entra **depois que a resposta chegou** — enquanto carrega,
          continua o esqueleto. Um vazio que aparecesse durante o carregamento
          diria "você não está em nenhuma partida" para quem tem doze.

          E é **por aba**: quem participa de partidas mas nunca criou nenhuma vê
          a lista numa e o vazio na outra. Um estado só, no nível da página,
          esconderia a lista que existe.
        */}
        {loading ? <SkeletonCard count={3} /> : events.length === 0 ? (
          /*
            Região com nome, e não uma `div` solta. São dois motivos, e o
            segundo é o que obriga:

            1. O leitor de tela anuncia o vazio como uma seção com título, em
               vez de despejar dois parágrafos sem contexto.
            2. O botão daqui e o do cabeçalho podem ter o **mesmo rótulo** —
               "Criar Partida" nas duas pontas —, e sem a região quem navega por
               botões ouve o mesmo nome duas vezes sem nada que os separe.
          */
          <EmptyState
            titulo={vazioDaAba.titulo}
            /*
              Outro caminho, e não um substituto do botão do cabeçalho: aquele
              continua onde está, e este é o que faz sentido a partir do vazio
              desta aba.
            */
            acao={
              <CreateButton
                type="button"
                onClick={() => navigate(vazioDaAba.destino)}
              >
                {vazioDaAba.botao}
              </CreateButton>
            }
          >
            {vazioDaAba.texto}
          </EmptyState>
        ) : (
          <Grid>
            {events.map(partidaDe).filter((ev) => ev?.id).sort(emOrdemDeJogo).map((ev) => {
              const status = rotuloDoStatus(ev.status)

              return (
                // O cartão inteiro navega para o detalhe, então todo controle dentro dele
                // precisa de stopPropagation — senão o modal abre e fecha no mesmo clique.
                <CartaoDePartida
                  key={ev.id}
                  nivelDoTitulo={2}
                  partida={ev}
                  aoAbrir={() => navigate(`/partida/${ev.id}`)}
                  selos={
                    <>
                      <MarcaDeVisibilidade visibility={ev.visibility} />
                      {/* Cor pelo tom do status (web#491). */}
                      <SeloDeStatus $tom={status.tom}>{status.label}</SeloDeStatus>
                    </>
                  }
                  rodape={activeTab === 'created' && (
                    <>
                      {ev.pixKey && <PixBox>
                        <span>Pix: {ev.pixKey}</span>
                        <button onClick={(e) => { e.stopPropagation(); copyPix(ev.pixKey) }}><Copy size={14} /> Copiar</button>
                      </PixBox>}
                      {(ev.status === 'WAITING' || ev.status === 'FULL') && (
                        <>
                          <SortearBtn onClick={(e) => { e.stopPropagation(); setRegrasEvent(ev) }}>
                            <ShieldCheck size={14} /> Regras de acesso
                          </SortearBtn>
                          <SortearBtn onClick={(e) => { e.stopPropagation(); setDrawEvent(ev) }}>
                            <Shuffle size={14} /> Sortear times
                          </SortearBtn>
                          <AcoesDoStatus>
                            <Botao tamanho="pequeno" icone={<Flag />} onClick={(e) => { e.stopPropagation(); void finalizarPartida(ev) }}>
                              Finalizar
                            </Botao>
                            <SegurarParaConfirmar
                              rotulo="Cancelar"
                              nomeDoQueAfeta={`partida em ${ev.court?.name ?? 'quadra'}`}
                              onConfirm={() => cancelarPartida(ev)}
                              aoConcluir={concluirCancelamento}
                            />
                          </AcoesDoStatus>
                        </>
                      )}
                      {ev.status === 'FINISHED' && (
                        <Botao tamanho="pequeno" onClick={(e) => { e.stopPropagation(); setAttendanceEvent(ev) }}>
                          <CheckSquare size={13} /> Confirmar presenças
                        </Botao>
                      )}
                    </>
                  )}
                />
              )
            })}
          </Grid>
        )}

        {/* Modal Sorteio de Times — o mesmo componente que o detalhe da
            partida usa, para os dois não divergirem (#266). */}
        {drawEvent && (
          <SorteioDeTimes partida={drawEvent} onClose={() => setDrawEvent(null)} />
        )}

        {/* Regras de acesso da partida já criada (#228). */}
        {regrasEvent && (
          <RegrasDaPartida
            partida={regrasEvent}
            onClose={() => setRegrasEvent(null)}
            onSaved={invalidarPartidas}
          />
        )}

        {/* O mesmo componente usado no detalhe da partida (#280). */}
        {attendanceEvent && (
          <ConfirmacaoDePresencas
            partida={attendanceEvent}
            onClose={() => setAttendanceEvent(null)}
          />
        )}
      </Container>
    </>
  )
}
