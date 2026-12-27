import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getSportMeta } from '../../hooks/useSports'
import { sportTextLabel } from '../../utils/sportText'
import { useForm } from 'react-hook-form'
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
  Court,
  Participation,
  Partida,
  PartidaRequirement,
  PartidaVisibility,
} from '../../types/api'
import { SorteioDeTimes } from '../../components/SorteioDeTimes'
import { ConfirmacaoDePresencas } from '../../components/ConfirmacaoDePresencas'
import { ConfiguracaoDeAcesso } from '../../components/ConfiguracaoDeAcesso'
import { RegrasDaPartida } from '../../components/RegrasDaPartida'
import { MarcaDeVisibilidade } from '../../components/MarcaDeVisibilidade'
import { teamsService } from '../../services/teams'
import { SortearBtn } from '../../components/SorteioDeTimes/styles'
import {
  Container, CreateButton, Tabs, Tab, PixBox, ModalOverlay,
  ModalContent, Form, ButtonGroup,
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
    titulo: 'Você não está em nenhuma partida',
    texto: 'Partida é onde o Só+1 acontece. Procure uma perto de você, entre, e o seu histórico começa no primeiro jogo.',
    botao: 'Quero Jogar',
    destino: '/quero-jogar',
  },
  created: {
    titulo: 'Você nunca criou nenhuma partida',
    texto: 'Criar é escolher a quadra, o horário e quantas vagas — o resto é a galera preenchendo. Você fica com o controle de quem entra.',
    botao: 'Criar Partida',
    destino: '/criar-partida',
  },
} as const

type AbaDePartidas = keyof typeof VAZIO_POR_ABA

interface FormularioPartida {
  date: string
  time: string
  maxPlayers: string
  totalValue: string
  pixKey: string
  courtId: string
}

export default function MinhasPartidas() {
  usePageHeader('Minhas Partidas', 'Gerencie as partidas que você criou ou está participando.')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  // Tipada pelas chaves do `VAZIO_POR_ABA`: as duas abas e o texto de vazio de
  // cada uma passam a ser a mesma lista, e uma aba nova sem vazio não compila.
  const [activeTab, setActiveTab] = useState<AbaDePartidas>('participating')
  const abaCriadas = useRef<HTMLButtonElement>(null)
  // Modal criar partida — inicializa a partir da URL para evitar flash
  const [isModalOpen, setIsModalOpen] = useState(() => searchParams.get('action') === 'criar')

  // Sorteio — a partida aberta no modal. O resto do estado (quantidade,
  // resultado, carregando) vive dentro do SorteioDeTimes.
  const [drawEvent, setDrawEvent] = useState<Partida | null>(null)

  // Presença
  const [attendanceEvent, setAttendanceEvent]           = useState<Partida | null>(null)

  // Regras de acesso da partida já criada (#228)
  const [regrasEvent, setRegrasEvent] = useState<Partida | null>(null)

  /**
   * Visibilidade e requisitos do formulário de criação.
   *
   * Ficam fora do `react-hook-form` porque não são campos: são duas estruturas
   * que o `ConfiguracaoDeAcesso` edita inteiras, e registrar uma lista de
   * requisitos no formulário custaria mais do que o `useState` resolve.
   */
  const [visibilidade, setVisibilidade] = useState<PartidaVisibility>('PUBLIC')
  const [requisitos, setRequisitos] = useState<PartidaRequirement[]>([])

  const { register, handleSubmit, reset } = useForm<FormularioPartida>()

  // Limpa o ?action=criar da URL após abrir o modal
  useEffect(() => {
    if (searchParams.get('action') === 'criar') {
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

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

  // Só busca quadras quando o modal abre — o `enabled` substitui o useEffect
  // condicional, e o resultado fica em cache para a segunda abertura.
  const { data: courts = [] } = useQuery<Court[]>({
    queryKey: chaves.quadras(),
    queryFn: async () => (await playerService.getCourts()).data || [],
    enabled: isModalOpen,
  })

  // Os times do organizador, para o requisito "ser do meu time". Só quando o
  // modal abre, pelo mesmo motivo das quadras.
  const { data: meusTimes = [] } = useQuery({
    queryKey: chaves.times.meus(),
    queryFn: () => teamsService.meusTimes(),
    enabled: isModalOpen,
  })

  /** Invalida as duas abas: criar ou alterar partida mexe nas duas listas. */
  const invalidarPartidas = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['eventos'] })
  }, [queryClient])

  const fecharCriacao = () => {
    setIsModalOpen(false)
    reset()
    setVisibilidade('PUBLIC')
    setRequisitos([])
  }

  const onSubmit = async (data: FormularioPartida) => {
    // Regra impossível de cumprir é recusada pela API com 422, e ali o erro
    // chegaria depois de a partida já existir. Barrar antes é o que evita a
    // partida criada com metade das regras.
    const seloSemSelo = requisitos.find((r) => r.type === 'BADGE' && (r.params?.badges?.length ?? 0) === 0)
    if (seloSemSelo) {
      toast.error('Marque ao menos um selo, ou remova a regra de selo.')
      return
    }

    try {
      const payload = {
        date: new Date(`${data.date}T${data.time}:00`).toISOString(),
        maxPlayers: parseInt(data.maxPlayers),
        totalValue: parseFloat(data.totalValue),
        pixKey: data.pixKey,
        visibility: visibilidade,
      }
      const criada = await playerService.createEvent(data.courtId, payload)

      /**
       * Os requisitos vão depois, porque a rota deles é pendurada na partida e
       * a partida precisa existir para ter id.
       *
       * Falhar aqui **não desfaz a criação**: a partida existe, e apagá-la para
       * "limpar" seria destruir o que deu certo por causa do que não deu. O
       * aviso diz exatamente isso, e manda o organizador para a edição — que é
       * onde ele conserta sem recomeçar.
       */
      const partida = criada.data
      if (partida && requisitos.length > 0) {
        try {
          for (const requisito of requisitos) {
            await playerService.upsertRequirement(
              data.courtId,
              partida.id,
              requisito.type,
              requisito.params ?? {},
            )
          }
        } catch (error) {
          // Montada, e não delegada ao `mensagemDeErro`: o motivo da API
          // sozinho parece dizer que a criação falhou, e ela não falhou.
          toast.error(
            `A partida foi criada, mas nem todas as regras foram salvas: ${mensagemDeErro(error, 'erro ao salvar a regra')}. Ajuste em "Regras de acesso".`,
          )
        }
      }

      fecharCriacao()
      setActiveTab('created')
      invalidarPartidas()
    } catch (error) {
      toast.error(mensagemDeErro(error, 'Erro ao criar partida'))
    }
  }

  const copyPix = (key: string) => {
    navigator.clipboard.writeText(key)
    toast.success('Chave PIX copiada!')
  }


  const finalizarPartida = async (ev: Partida) => {
    if (!window.confirm('Tem certeza que deseja finalizar esta partida?')) return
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
            Criar Partida
          </CreateButton>
        </PageActions>

        <Tabs>
          <Tab $active={activeTab === 'participating'} onClick={() => setActiveTab('participating')}>
            Participando
          </Tab>
          <Tab ref={abaCriadas} $active={activeTab === 'created'} onClick={() => setActiveTab('created')}>
            Criados por mim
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
            {events.map((event) => {
              const ev = ('match' in event && event.match ? event.match : event) as Partida
              if (!ev || !ev.id) return null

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
                      <PixBox>
                        <span>PIX: {ev.pixKey}</span>
                        <button onClick={(e) => { e.stopPropagation(); copyPix(ev.pixKey) }}><Copy size={14} /> Copiar</button>
                      </PixBox>
                      {(ev.status === 'WAITING' || ev.status === 'FULL') && (
                        <>
                          <SortearBtn onClick={(e) => { e.stopPropagation(); setRegrasEvent(ev) }}>
                            <ShieldCheck size={14} /> Regras de acesso
                          </SortearBtn>
                          <SortearBtn onClick={(e) => { e.stopPropagation(); setDrawEvent(ev) }}>
                            <Shuffle size={14} /> Sortear Times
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
                          <CheckSquare size={13} /> Confirmar Presenças
                        </Botao>
                      )}
                    </>
                  )}
                />
              )
            })}
          </Grid>
        )}

        {/* Modal Criar Partida */}
        {isModalOpen && (
          <ModalOverlay>
            <ModalContent>
              <h2>Criar Partida</h2>
              <Form onSubmit={handleSubmit(onSubmit)}>
                <div>
                  <label>Quadra / Local</label>
                  <select {...register('courtId', { required: true })}>
                    <option value="">Selecione a quadra</option>
                    {courts.map((court: Court) => (
                      <option key={court.id} value={court.id}>
                        {court.place?.name} - {court.name} ({sportTextLabel(getSportMeta(court.type))})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label>Data</label>
                    <input type="date" {...register('date', { required: true })} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>Horário</label>
                    <input type="time" {...register('time', { required: true })} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label>Nº de Participantes</label>
                    <input type="number" {...register('maxPlayers', { required: true })} min="2" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>Valor Total (R$)</label>
                    <input type="number" step="0.01" {...register('totalValue', { required: true })} />
                  </div>
                </div>
                <div>
                  <label>Chave PIX (Para receber)</label>
                  <input type="text" {...register('pixKey', { required: true })} placeholder="CPF, Email, Telefone..." />
                </div>

                {/* Visibilidade e requisitos, na criação (#228). O mesmo
                    componente edita a partida já criada, para as duas telas não
                    divergirem sobre o que cada regra significa. */}
                <ConfiguracaoDeAcesso
                  visibilidade={visibilidade}
                  aoMudarVisibilidade={setVisibilidade}
                  requisitos={requisitos}
                  aoMudarRequisitos={setRequisitos}
                  times={meusTimes}
                />

                <ButtonGroup>
                  <button type="button" className="cancel" onClick={fecharCriacao}>Cancelar</button>
                  <button type="submit" className="submit">Criar partida</button>
                </ButtonGroup>
              </Form>
            </ModalContent>
          </ModalOverlay>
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
