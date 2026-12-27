import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast } from 'sonner'
import { Plus, X } from 'lucide-react'
import { usePageHeader } from '../../../components/DashboardLayout/pageHeader'
import { useAuth } from '../../../contexts/AuthContext'
import { useSports } from '../../../hooks/useSports'
import { turmasService } from '../../../services/turmas'
import * as placesService from '../../../services/places'
import * as courtsService from '../../../services/courts'
import { chaves } from '../../../lib/queryClient'
import { toastErroDeApi } from '../../../utils/toastErro'
import { Skeleton } from '../../../components/Skeleton'
import type { Court, CourtType, Place, Turma } from '../../../types/api'
import {
  Acoes, AcoesDoForm, AcoesSecundarias, Aviso, Botao, BotaoLeve, Caixa, Campo, Cartao, Dados, Detalhe, Erro,
  ErroDoCampo, EscolherProfessor, Explicacao, Form, GrupoDoDia, Horario, Input, Lado, Lista,
  Ocupacao, Rotulo, Select, SelectDoCartao, Selo, SemProfessor, SeletorDeEspaco, TituloDaCaixa,
  TituloDoDia, Topo, Valor, Vazio,
} from './styles'
import { formatarReais } from '../../../utils/formatCurrency'
import { NotaDeObrigatorios, Obrigatorio } from '../../../components/CampoObrigatorio'

/**
 * `0 = domingo`, e a ordem é a da api.
 *
 * Mesma convenção do expediente do espaço (api#454) e do `Turma.diaDaSemana`.
 * Um array indexado por 0..6 é o que impede a tradução de escorregar — é o
 * índice que manda, não a posição na frase.
 */
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

const schema = yup.object({
  courtId: yup.string().required('Escolha a quadra'),
  modalidade: yup.string().required('Escolha a modalidade'),
  diaDaSemana: yup.number().typeError('Escolha o dia').min(0).max(6).required('Escolha o dia'),
  horario: yup.string().matches(HORA, 'Horário inválido — use HH:mm').required('Informe o horário'),
  duracaoMinutos: yup.number().typeError('Informe a duração').integer().positive('Duração inválida').required('Informe a duração'),
  vagas: yup.number().typeError('Informe as vagas').integer().positive('Vagas inválidas').required('Informe as vagas'),
  valorMensalidade: yup.number().typeError('Informe a mensalidade').min(0, 'Valor inválido').required('Informe a mensalidade'),
  /**
   * `""` no `<select>` quer dizer "sem professor".
   *
   * A api espera `null` para isso — string vazia não passa na validação dela.
   * A conversão é da tela, e acontece no `paraApi` abaixo.
   */
  professorId: yup.string().defined(),
})

type Formulario = yup.InferType<typeof schema>

const VAZIO: Formulario = {
  courtId: '', modalidade: '', diaDaSemana: 2, horario: '19:00',
  duracaoMinutos: 60, vagas: 20, valorMensalidade: 0, professorId: '',
}

/**
 * O fim da aula, por aritmética de relógio.
 *
 * Não usa `Date`: `horario` é hora de parede — `"19:00"` na quadra é 19h na
 * quadra — e passar por `Date` traria o fuso do navegador para dentro de uma
 * conta que não tem instante nenhum. É o mesmo motivo pelo qual a api precisou
 * escrever o `horarioDeParede.ts`.
 */
function faixaDeHorario(horario: string, duracaoMinutos: number) {
  const [h, m] = horario.split(':').map(Number)
  const fim = (h * 60 + m + duracaoMinutos) % (24 * 60)
  const doisDigitos = (n: number) => String(n).padStart(2, '0')
  return `${horario} – ${doisDigitos(Math.floor(fim / 60))}:${doisDigitos(fim % 60)}`
}

/** `valorMensalidade` vem string (é `Decimal` na api) — some com `Number` antes. */
const emReais = formatarReais

/**
 * As turmas do espaço, para o dono (web#390, api#472).
 *
 * ## Com `PlanGate` na rota, desde a api#531
 *
 * A escolinha virou funcionalidade paga: `ESCOLINHA` cobre turma, matrícula,
 * mensalidade, aula e chamada num valor só, porque vender "turma sem chamada"
 * seria vender um caderno pela metade. O portão fica na rota (`arvore.tsx`) e
 * não aqui dentro — chegar pela URL abriria a tela que o menu marca com
 * cadeado.
 *
 * A **chamada** é a única tela da escolinha sem portão, e é de propósito: a api
 * deixou `chamada.routes` e `aula.routes` fora, porque o plano decide o que o
 * dono pode montar e não decide que a aula de amanhã deixe de ter chamada.
 *
 * ## Desativar não é apagar
 *
 * Não existe `DELETE` de turma. Turma que já teve aula e matrícula não pode
 * sumir levando a história junto — então o botão diz **Desativar**, a turma
 * continua na lista, esmaecida, e dá para reativar.
 */
export default function OwnerTurmas() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [espacos, setEspacos] = useState<Place[]>([])
  const [placeId, setPlaceId] = useState('')
  /* Sem isto não dá para separar "ainda buscando os espaços" de "não tem
     nenhum": nos dois casos o `placeId` é `''`, e um pisca o estado vazio na
     cara de quem tem espaço, o outro carrega para sempre. */
  const [carregandoEspacos, setCarregandoEspacos] = useState(true)
  const [abrindo, setAbrindo] = useState(false)
  const [maisAcoesAbertas, setMaisAcoesAbertas] = useState<Set<string>>(() => new Set())
  const { sports } = useSports()

  usePageHeader('Turmas', 'Horários, vagas e mensalidades.')

  /* O espaço vem do seletor, e não da rota — menu não carrega parâmetro. O
     `?placeId=` mantém funcionando quem chega por atalho já no espaço certo. */
  useEffect(() => {
    placesService.mine().then((resposta) => {
      // Os do dono, ou todos para o admin: quem filtra é a api (api#618).
      const meus = resposta.data.data
      setEspacos(meus)
      const pedido = searchParams.get('placeId')
      setPlaceId(meus.some((espaco) => espaco.id === pedido) ? pedido! : meus[0]?.id ?? '')
    }).catch(() => setEspacos([])).finally(() => setCarregandoEspacos(false))
  }, [searchParams, user?.id, user?.role])

  const trocarEspaco = (id: string) => {
    setPlaceId(id)
    setSearchParams({ placeId: id })
    setAbrindo(false)
  }

  const turmas = useQuery({
    queryKey: chaves.turmas(placeId),
    queryFn: () => turmasService.listar(placeId),
    enabled: Boolean(placeId),
  })

  const membros = useQuery({
    queryKey: chaves.membrosDoEspaco(placeId),
    queryFn: () => turmasService.membros(placeId),
    enabled: Boolean(placeId),
  })

  const quadras = useQuery({
    queryKey: chaves.quadrasDoEspaco(placeId),
    queryFn: () => courtsService.getCourtsByPlace(placeId).then((envelope) => envelope.data),
    enabled: Boolean(placeId),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Formulario>({
    resolver: yupResolver(schema),
    defaultValues: VAZIO,
  })

  const invalidar = () => {
    void queryClient.invalidateQueries({ queryKey: chaves.turmas(placeId) })
  }

  const cadastrar = useMutation({
    mutationFn: (dados: Formulario) => turmasService.cadastrar(placeId, {
      courtId: dados.courtId,
      modalidade: dados.modalidade as CourtType,
      diaDaSemana: Number(dados.diaDaSemana),
      horario: dados.horario,
      duracaoMinutos: Number(dados.duracaoMinutos),
      vagas: Number(dados.vagas),
      valorMensalidade: Number(dados.valorMensalidade),
      // `""` é "sem professor", e a api quer `null`.
      professorId: dados.professorId === '' ? null : dados.professorId,
    }),
    onSuccess: (turma) => {
      toast.success(`Turma de ${DIAS[turma.diaDaSemana].toLowerCase()} às ${turma.horario} cadastrada.`)
      reset(VAZIO)
      setAbrindo(false)
      invalidar()
    },
    onError: (err) => toastErroDeApi(err),
  })

  /**
   * Editar e desativar são o mesmo `PATCH`.
   *
   * Manda **só** o que mudou: a api recusa corpo vazio (`ao-menos-um`), e
   * mandar o resto junto reescreveria campo que ninguém tocou.
   */
  const alternarAtiva = useMutation({
    mutationFn: ({ turma }: { turma: Turma }) =>
      turmasService.atualizar(placeId, turma.id, { ativa: !turma.ativa }),
    onSuccess: (turma) => {
      toast.success(turma.ativa
        ? 'Turma reativada — a quadra volta a ficar ocupada nesse horário.'
        : 'Turma desativada. Ela continua no histórico, e a quadra ficou livre.')
      invalidar()
    },
    onError: (err) => toastErroDeApi(err),
  })

  const tirarProfessor = useMutation({
    mutationFn: (turma: Turma) => turmasService.atualizar(placeId, turma.id, { professorId: null }),
    onSuccess: () => {
      toast.success('Professor removido da turma. A turma continua como está.')
      invalidar()
    },
    onError: (err) => toastErroDeApi(err),
  })

  /**
   * O caminho de volta do `tirarProfessor` (#407).
   *
   * Sem ele, *Tirar professor* era porta de mão única: a turma ficava sem
   * professor para sempre, e a única saída era apagá-la e refazer — perdendo
   * matrículas, chamadas e mensalidades. A api sempre soube fazer isto, e tem
   * teste; faltava a tela.
   *
   * `professorId` é o id do **vínculo** (`PlaceMember`), e não o do usuário.
   * Mandar o `userId` devolve 422 `PROFESSOR_NOT_IN_PLACE`, e a mensagem não
   * explica o engano — é a armadilha que a #390 documentou, e é por isso que o
   * `<option>` carrega `membro.id`.
   */
  const porProfessor = useMutation({
    mutationFn: ({ turma, professorId }: { turma: Turma; professorId: string }) =>
      turmasService.atualizar(placeId, turma.id, { professorId }),
    onSuccess: (turma) => {
      toast.success(`Agora ${turma.professor?.user.name ?? 'o professor'} dá esta aula.`)
      invalidar()
    },
    onError: (err) => toastErroDeApi(err),
  })

  const rotuloDaModalidade = (tipo: CourtType) =>
    sports.find((s) => s.id === tipo)?.label ?? tipo

  const alternarMaisAcoes = (turmaId: string) => {
    setMaisAcoesAbertas((anteriores) => {
      const proximas = new Set(anteriores)
      if (proximas.has(turmaId)) proximas.delete(turmaId)
      else proximas.add(turmaId)
      return proximas
    })
  }

  /* A api já entrega ordenada por dia e horário; agrupar só quebra a lista onde
     o dia vira, sem reordenar nada. */
  const porDia = useMemo(() => {
    const grupos = new Map<number, Turma[]>()
    for (const turma of turmas.data ?? []) {
      const lista = grupos.get(turma.diaDaSemana) ?? []
      lista.push(turma)
      grupos.set(turma.diaDaSemana, lista)
    }
    return [...grupos.entries()]
  }, [turmas.data])

  const nomeDoEspaco = espacos.find((espaco) => espaco.id === placeId)?.name
  const semQuadra = quadras.isSuccess && quadras.data.length === 0
  const semProfessor = membros.isSuccess && membros.data.length === 0

  return (
    <div>
      <SeletorDeEspaco
        aria-label="Estabelecimento"
        value={placeId}
        onChange={(evento) => trocarEspaco(evento.target.value)}
      >
        {espacos.length === 0 && <option value="">Nenhum estabelecimento</option>}
        {espacos.map((espaco) => (
          <option key={espaco.id} value={espaco.id}>{espaco.name}</option>
        ))}
      </SeletorDeEspaco>

      <Caixa>
        <Topo>
          <div>
            <TituloDaCaixa>
              Cadastrar turma{nomeDoEspaco ? ` em ${nomeDoEspaco}` : ''}
            </TituloDaCaixa>
            <Explicacao>
              A turma é a regra — <strong>toda</strong> terça às 19h, e não uma terça
              específica. Quem ocupa a quadra é cada aula gerada a partir dela.
            </Explicacao>
          </div>
          {!abrindo && (
            <Botao type="button" onClick={() => setAbrindo(true)} disabled={!placeId || semQuadra}>
              <Plus size={16} aria-hidden />
              Nova turma
            </Botao>
          )}
        </Topo>

        {semQuadra && (
          <Vazio>
            Este espaço ainda não tem quadra cadastrada, e a turma precisa de uma.
            Cadastre a primeira em <strong>Meus Estabelecimentos</strong>.
          </Vazio>
        )}

        {abrindo && !semQuadra && (
          <Form onSubmit={handleSubmit((dados) => cadastrar.mutate(dados))} noValidate>
            <NotaDeObrigatorios />
            <Campo>
              <Rotulo htmlFor="courtId">Quadra<Obrigatorio /></Rotulo>
              <Select id="courtId" $erro={Boolean(errors.courtId)} {...register('courtId')} aria-required="true">
                <option value="">Escolha a quadra</option>
                {(quadras.data ?? []).map((quadra: Court) => (
                  <option key={quadra.id} value={quadra.id}>{quadra.name}</option>
                ))}
              </Select>
              {errors.courtId && <ErroDoCampo>{errors.courtId.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="modalidade">Modalidade<Obrigatorio /></Rotulo>
              <Select id="modalidade" $erro={Boolean(errors.modalidade)} {...register('modalidade')} aria-required="true">
                <option value="">Escolha a modalidade</option>
                {sports.map((esporte) => (
                  <option key={esporte.id} value={esporte.id}>{esporte.label}</option>
                ))}
              </Select>
              {errors.modalidade && <ErroDoCampo>{errors.modalidade.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="diaDaSemana">Dia da semana<Obrigatorio /></Rotulo>
              <Select id="diaDaSemana" $erro={Boolean(errors.diaDaSemana)} {...register('diaDaSemana')} aria-required="true">
                {DIAS.map((dia, indice) => (
                  <option key={dia} value={indice}>{dia}</option>
                ))}
              </Select>
              {errors.diaDaSemana && <ErroDoCampo>{errors.diaDaSemana.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="horario">Horário<Obrigatorio /></Rotulo>
              <Input id="horario" type="time" $erro={Boolean(errors.horario)} {...register('horario')} aria-required="true" />
              {errors.horario && <ErroDoCampo>{errors.horario.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="duracaoMinutos">Duração (min)<Obrigatorio /></Rotulo>
              <Input id="duracaoMinutos" type="number" min={1} $erro={Boolean(errors.duracaoMinutos)} {...register('duracaoMinutos')} aria-required="true" />
              {errors.duracaoMinutos && <ErroDoCampo>{errors.duracaoMinutos.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="vagas">Vagas<Obrigatorio /></Rotulo>
              <Input id="vagas" type="number" min={1} $erro={Boolean(errors.vagas)} {...register('vagas')} aria-required="true" />
              {errors.vagas && <ErroDoCampo>{errors.vagas.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="valorMensalidade">Mensalidade (R$)<Obrigatorio /></Rotulo>
              <Input id="valorMensalidade" type="number" min={0} step="0.01" $erro={Boolean(errors.valorMensalidade)} {...register('valorMensalidade')} aria-required="true" />
              {errors.valorMensalidade && <ErroDoCampo>{errors.valorMensalidade.message}</ErroDoCampo>}
            </Campo>

            <Campo>
              <Rotulo htmlFor="professorId">Professor</Rotulo>
              <Select id="professorId" {...register('professorId')}>
                <option value="">Sem professor</option>
                {(membros.data ?? []).map((membro) => (
                  <option key={membro.id} value={membro.id}>{membro.user.name}</option>
                ))}
              </Select>
              {semProfessor && (
                <ErroDoCampo as="span">
                  Ninguém tem vínculo de professor aqui ainda — convide em Professores.
                </ErroDoCampo>
              )}
            </Campo>

            <Aviso role="note">
              Cadastrar já <strong>ocupa a quadra</strong> nesse horário pelas próximas 8 semanas.
              Ninguém consegue marcar partida por cima, e desativar a turma devolve a quadra.
            </Aviso>

            <AcoesDoForm>
              <Botao type="submit" disabled={cadastrar.isPending}>
                {cadastrar.isPending ? 'Cadastrando…' : 'Cadastrar turma'}
              </Botao>
              <BotaoLeve type="button" onClick={() => { setAbrindo(false); reset(VAZIO) }}>
                <X size={14} aria-hidden />
                Cancelar
              </BotaoLeve>
            </AcoesDoForm>
          </Form>
        )}
      </Caixa>

      <Caixa>
        <TituloDaCaixa>Turmas cadastradas</TituloDaCaixa>
        <Explicacao>Do domingo para o sábado, na ordem em que acontecem.</Explicacao>

        {/* A guarda do `placeId` espelha o `enabled` da consulta, e precisa vir
            ANTES de qualquer `isPending`. No TanStack Query v5 uma consulta
            desabilitada nasce `pending` e fica assim para sempre, porque nunca
            chega a buscar: quem tem zero espaço caía exatamente aí — esqueleto
            infinito, sem erro e sem estado vazio.

            O par `enabled`/guarda é o que mantém o `data` garantido depois: o
            `isLoading` resolveria o carregamento e devolveria `data` como
            `undefined` para o resto da árvore. */}
        {!placeId ? (
          carregandoEspacos ? (
            <Lista aria-busy><Skeleton height="72px" /><Skeleton height="72px" /></Lista>
          ) : (
            <Vazio>
              Nenhum espaço cadastrado ainda. Turma é o que um espaço vende, então
              cadastre o seu em <strong>Meus Estabelecimentos</strong> antes.
            </Vazio>
          )
        ) : turmas.isPending ? (
          <Lista aria-busy><Skeleton height="72px" /><Skeleton height="72px" /></Lista>
        ) : turmas.isError ? (
          <Erro role="alert">Não foi possível carregar as turmas.</Erro>
        ) : turmas.data.length === 0 ? (
          <Vazio>
            Nenhuma turma ainda. Cadastre a primeira acima — é o que o seu espaço
            vende: um grupo fixo, no mesmo dia e horário, com mensalidade.
          </Vazio>
        ) : (
          <Lista>
            {porDia.map(([dia, doDia]) => (
              <GrupoDoDia key={dia}>
                <TituloDoDia>{DIAS[dia]}</TituloDoDia>
                <Lista>
                  {doDia.map((turma) => {
                    const lotada = turma.matriculasAtivas >= turma.vagas
                    return (
                      <li key={turma.id}>
                        <Cartao $inativa={!turma.ativa}>
                          <Dados>
                            <Horario>{faixaDeHorario(turma.horario, turma.duracaoMinutos)}</Horario>
                            <Detalhe>
                              {/* Quadra com o nome da modalidade não repete: "Beach Tennis · Beach Tennis". */}
                              {[...new Set([rotuloDaModalidade(turma.modalidade), turma.court.name])].join(' · ')}
                              {!turma.ativa && <> · <Selo>Inativa</Selo></>}
                            </Detalhe>
                            {turma.professor ? (
                              <Detalhe>Prof. {turma.professor.user.name}</Detalhe>
                            ) : semProfessor ? (
                              /* Espaço sem nenhum vínculo: o seletor não teria o
                                 que oferecer, e aponta para onde se resolve —
                                 mesmo estado vazio do formulário de cadastro. */
                              <SemProfessor>
                                Sem professor — ninguém tem vínculo aqui ainda, convide em Professores.
                              </SemProfessor>
                            ) : (
                              <EscolherProfessor>
                                <SemProfessor>Sem professor</SemProfessor>
                                <SelectDoCartao
                                  aria-label={`Escolher o professor da turma de ${DIAS[turma.diaDaSemana].toLowerCase()} às ${turma.horario}`}
                                  value=""
                                  disabled={porProfessor.isPending}
                                  onChange={(evento) => {
                                    const professorId = evento.target.value
                                    if (professorId) porProfessor.mutate({ turma, professorId })
                                  }}
                                >
                                  <option value="">Escolha o professor</option>
                                  {(membros.data ?? []).map((membro) => (
                                    <option key={membro.id} value={membro.id}>{membro.user.name}</option>
                                  ))}
                                </SelectDoCartao>
                              </EscolherProfessor>
                            )}
                          </Dados>

                          <Lado>
                            <Ocupacao
                              $lotada={lotada}
                              title={lotada ? 'Turma lotada' : `${turma.vagas - turma.matriculasAtivas} vaga(s) livre(s)`}
                            >
                              {turma.matriculasAtivas} / {turma.vagas}
                            </Ocupacao>
                            <Valor>{emReais(turma.valorMensalidade)}/mês</Valor>
                            <Acoes>
                              {/* A porta para a #391. Vem primeiro porque é a
                                  ação mais frequente do cartão: o dono mexe na
                                  lista de alunos toda semana, e no cadastro da
                                  turma quase nunca. */}
                              <BotaoLeve
                                tipo="principal"
                                type="button"
                                onClick={() => navigate(`/owner/turmas/${turma.id}/alunos?placeId=${placeId}`)}
                              >
                                Alunos
                              </BotaoLeve>
                              <BotaoLeve
                                tipo="secundario"
                                type="button"
                                onClick={() => navigate(`/owner/turmas/${turma.id}/chamada?placeId=${placeId}`)}
                              >
                                Chamada
                              </BotaoLeve>
                              <BotaoLeve
                                tipo="secundario"
                                type="button"
                                onClick={() => navigate(`/owner/turmas/${turma.id}/mensalidades?placeId=${placeId}`)}
                              >
                                Mensalidades
                              </BotaoLeve>
                              {(turma.ativa || turma.professor) && (
                                <BotaoLeve
                                  tipo="discreto"
                                  type="button"
                                  aria-expanded={maisAcoesAbertas.has(turma.id)}
                                  onClick={() => alternarMaisAcoes(turma.id)}
                                >
                                  Mais ações
                                </BotaoLeve>
                              )}
                              {!turma.ativa && (
                                <BotaoLeve
                                  tipo="discreto"
                                  type="button"
                                  onClick={() => alternarAtiva.mutate({ turma })}
                                  disabled={alternarAtiva.isPending}
                                >
                                  Reativar
                                </BotaoLeve>
                              )}
                              {maisAcoesAbertas.has(turma.id) && (
                                <AcoesSecundarias>
                                  {turma.professor && (
                                    <BotaoLeve
                                      tipo="discreto"
                                      type="button"
                                      onClick={() => tirarProfessor.mutate(turma)}
                                      disabled={tirarProfessor.isPending}
                                    >
                                      Tirar professor
                                    </BotaoLeve>
                                  )}
                                  {turma.ativa && (
                                    <BotaoLeve
                                      tipo="discreto"
                                      type="button"
                                      onClick={() => alternarAtiva.mutate({ turma })}
                                      disabled={alternarAtiva.isPending}
                                    >
                                      Desativar
                                    </BotaoLeve>
                                  )}
                                </AcoesSecundarias>
                              )}
                            </Acoes>
                          </Lado>
                        </Cartao>
                      </li>
                    )
                  })}
                </Lista>
              </GrupoDoDia>
            ))}
          </Lista>
        )}
      </Caixa>
    </div>
  )
}
