import { ArrowLeft, Check, LandPlot, PartyPopper, TriangleAlert, X } from 'lucide-react'
import { AlvoDoCartao } from '../../styles/cartaoClicavel'
import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useSports } from '../../hooks/useSports'
import SportIcon from '../../components/SportIcon'
import * as usersService from '../../services/users'
import { searchCourts } from '../../services/courts'
import { createEvent } from '../../services/events'
import { playerService } from '../../services/playerService'
import { teamsService } from '../../services/teams'
import { chaves } from '../../lib/queryClient'
import type { Court, PartidaRequirement, PartidaVisibility, Place, SportProfile } from '../../types/api'
import { mensagemDeErro } from '../../utils/apiError'
import { NotaDeObrigatorios, Obrigatorio } from '../../components/CampoObrigatorio'
import { ConfiguracaoDeAcesso } from '../../components/ConfiguracaoDeAcesso'
import { AgendaDaQuadra } from '../../components/AgendaDaQuadra'
import { useAgendaDaQuadra } from '../../hooks/useAgendaDaQuadra'
import { conflitoNaAgenda, fimDaPartida, faixaDeHorario } from '../../utils/agenda'
import { useCotacaoDoHorario } from '../../hooks/useCotacaoDoHorario'
import { detalhamentoPorExtenso, reaisCurtos, seloDePrecoDaQuadra } from '../../utils/faixasDePreco'
import {
  Container, StepIndicator, Step, StepDot, StepLine, Card, SectionTitle, CourtsGrid, CourtCard, CourtName, CourtInfo, SportBadge, Form, Row, Field, Label, Input, ErrorMsg, HintMsg, Actions, BackButton, NextButton, LoadingState, SuccessBox, SuccessActions, PrimaryBtn, SecondaryBtn, SportChipsGrid, SportChip, PlacesGrid, PlaceCard, PlaceName, PlaceAddress, PlaceCourtCount, BreadcrumbBar, BreadcrumbTag, BreadcrumbSep, CotacaoBox,
  FaixaDeErro,
  ExpandirModalidades, RotuloSemQuadra,
} from './styles'
import { valorPorPessoa } from '../../utils/formatCurrency'
import EmptyState from '../../components/EmptyState'
import { usePageHeader } from '../../components/DashboardLayout/pageHeader'

/**
 * Campo numérico vazio chega como `''` e a conversão do yup vira `NaN` — que
 * não é nulo, então o `typeError` respondia antes do `.required()` e o usuário
 * lia "Informe um número válido" onde o time tinha escrito "Informe o número de
 * vagas".
 *
 * Transformando em `undefined`, quem responde é o `.required()`. Some junto a
 * necessidade do `typeError`: com `type="number"`, o navegador já entrega `''`
 * para qualquer coisa que não seja número, então não existe caminho pela
 * interface que produza `NaN` — a mensagem dele seria mais uma que ninguém vê.
 */
const numeroOuIndefinido = (convertido: number, original: unknown) =>
  original === '' || original === null || Number.isNaN(convertido) ? undefined : convertido

const schema = yup.object({
  date: yup
    .string()
    .required('Informe a data e horário')
    .test('future', 'A data deve ser no futuro', v => !v || new Date(v) > new Date()),
  /**
   * Duração em minutos (api#445). Opcional aqui como é opcional lá: quem não
   * informa fica com 60, e é a api que aplica esse padrão — repeti-lo no
   * formulário criaria dois lugares para mudá-lo no dia em que ele mudar.
   *
   * Os limites são os da api (15 a 480). Ficam duplicados de propósito: o
   * formulário recusa antes de gastar uma requisição, e a api continua sendo a
   * guarda de verdade para quem não passa por esta tela.
   */
  durationMinutes: yup
    .number()
    .transform(numeroOuIndefinido)
    .min(15, 'Mínimo 15 minutos')
    .max(480, 'Máximo 8 horas')
    .optional(),
  maxPlayers: yup
    .number()
    .transform(numeroOuIndefinido)
    .min(2, 'Mínimo 2 jogadores')
    .max(50, 'Máximo 50 jogadores')
    .required('Informe o número de vagas'),
  totalValue: yup
    .number()
    .transform(numeroOuIndefinido)
    .moreThan(0, 'Informe um valor maior que zero')
    .required('Informe o valor total da partida'),
  pixKey: yup
    .string()
    .trim()
    .required('Informe a chave Pix para pagamento'),
})

type FormValues = yup.InferType<typeof schema>

const STEPS = ['Escolher quadra', 'Detalhes da partida', 'Confirmação']
const MIN_DATE = new Date(Date.now() + 60000).toISOString().slice(0, 16)

export default function CriarPartida() {
  usePageHeader('Criar Partida', 'Abra vagas e complete o jogo.')
  const navigate   = useNavigate()
  const { sports } = useSports()

  const [step, setStep]                 = useState(0)
  const [courts, setCourts]             = useState<Court[]>([])
  const [loadingCourts, setLoadingCourts] = useState(true)
  const [courtsComplete, setCourtsComplete] = useState(false)
  const [showAllSports, setShowAllSports] = useState(false)
  const [selectedCourt, setSelectedCourt] = useState<Court | null>(null)
  const [submitting, setSubmitting]     = useState(false)
  const [error, setError]               = useState<string | null>(null)

  // Visibilidade e requisitos de entrada (#228). Ficam fora do `react-hook-form`
  // porque não são campos: são duas estruturas que o `ConfiguracaoDeAcesso`
  // edita inteiras.
  const [visibilidade, setVisibilidade] = useState<PartidaVisibility>('PUBLIC')
  const [requisitos, setRequisitos]     = useState<PartidaRequirement[]>([])

  /** Os times do organizador, para o requisito "ser do meu time" (api#224). */
  const { data: meusTimes = [] } = useQuery({
    queryKey: chaves.times.meus(),
    queryFn: () => teamsService.meusTimes(),
  })

  const { data: perfisEsportivos = [] } = useQuery<SportProfile[]>({
    queryKey: chaves.perfisEsportivos(),
    queryFn: async () => (await usersService.getSportProfiles()).data.data ?? [],
  })

  // Sub-etapas do step 0
  const [filterSport, setFilterSport]   = useState('')   // CourtType enum value
  const [filterPlace, setFilterPlace]   = useState<Place | null>(null) // objeto place

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema) })

  useEffect(() => {
    searchCourts()
      .then((res) => {
        setCourts(res.data || [])
        /* `/courts` é uma lista completa no contrato atual. Se a API passar a
           responder como lista paginada, só consideramos completa na última
           página — nunca marcamos modalidade como indisponível a partir de um
           recorte parcial. */
        const pagina = (res as typeof res & { pagina?: { proximo: string | null } }).pagina
        setCourtsComplete(!pagina || pagina.proximo === null)
      })
      .catch(() => {
        setCourts([])
        setCourtsComplete(false)
      })
      .finally(() => setLoadingCourts(false))
  }, [])

  const sportOptions = sports

  const courtSports = useMemo(() => new Set(courts.map((court) => court.type)), [courts])

  const { initialSportOptions, remainingSportOptions } = useMemo(() => {
    const byId = new Map(sportOptions.map((sport) => [sport.id, sport]))
    const profileFirst = perfisEsportivos
      .map((perfil) => byId.get(perfil.sport))
      .filter((sport): sport is NonNullable<typeof sport> => Boolean(sport))
    const profileIds = new Set(profileFirst.map((sport) => sport.id))
    const currentOrder = sportOptions.filter((sport) => !profileIds.has(sport.id))
    const hasCourt = (sport: (typeof sportOptions)[number]) =>
      !courtsComplete || courtSports.has(sport.id)
    const initial = [...profileFirst, ...currentOrder].filter(hasCourt).slice(0, 6)
    const initialIds = new Set(initial.map((sport) => sport.id))

    return {
      initialSportOptions: initial,
      remainingSportOptions: sportOptions.filter((sport) => !initialIds.has(sport.id)),
    }
  }, [courtSports, courtsComplete, perfisEsportivos, sportOptions])

  const displayedSportOptions = showAllSports
    ? [...initialSportOptions, ...remainingSportOptions]
    : initialSportOptions

  // Places únicas para o esporte selecionado
  const sportCourts = useMemo(
    () => courts.filter(c => c.type === filterSport),
    [courts, filterSport]
  )

  const availablePlaces = useMemo(() => {
    const map = new Map()
    sportCourts.forEach(c => {
      if (c.place && !map.has(c.place.id)) map.set(c.place.id, c.place)
    })
    return [...map.values()]
  }, [sportCourts])

  // Quadras do esporte + place selecionados
  const placeCourts = useMemo(
    () => sportCourts.filter(c => c.place?.id === filterPlace?.id),
    [sportCourts, filterPlace]
  )

  // Auto-seleciona quadra se só há 1 opção
  const handleSelectPlace = (place: Place) => {
    setFilterPlace(place)
    const courts = sportCourts.filter(c => c.place?.id === place.id)
    if (courts.length === 1) {
      setSelectedCourt(courts[0])
      setStep(1)
    }
  }

  const onSubmit = async (data: FormValues) => {
    if (!selectedCourt) return

    // Regra impossível de cumprir é recusada pela API com 422, e ali o erro
    // chegaria depois de a partida já existir. Barrar antes é o que evita a
    // partida criada com metade das regras.
    const seloSemSelo = requisitos.find(
      (r) => r.type === 'BADGE' && (r.params?.badges?.length ?? 0) === 0,
    )
    if (seloSemSelo) {
      setError('Marque ao menos um selo, ou remova a regra de selo.')
      return
    }

    /**
     * A tela barra antes de gastar a requisição — mas **a api continua sendo a
     * guarda de verdade**, e o 409 dela segue tratado no `catch`. Esta lista
     * foi lida quando a data foi escolhida, e alguém pode ter marcado a quadra
     * nesse meio-tempo; uma tela que confiasse só em si mesma criaria a partida
     * por cima da de outra pessoa.
     */
    if (conflitoDeHorario) {
      setError(
        `A quadra já está ocupada nesse horário: ${conflitoDeHorario.descricao}, ${faixaDeHorario(conflitoDeHorario)}. Escolha outro horário.`,
      )
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        ...data,
        date:       new Date(data.date).toISOString(),
        maxPlayers: Number(data.maxPlayers),
        totalValue: Number(data.totalValue),
        visibility: visibilidade,
        // Campo vazio some do payload em vez de virar 60 aqui: quem decide o
        // padrão é a api, e mandar o número explicitamente esconderia dela a
        // diferença entre "escolhi uma hora" e "não escolhi nada".
        ...(data.durationMinutes ? { durationMinutes: Number(data.durationMinutes) } : {}),
      }
      const criada = await createEvent(selectedCourt.id, payload)

      /**
       * Os requisitos vão depois, porque a rota deles é pendurada na partida e
       * a partida precisa existir para ter id.
       *
       * Falhar aqui **não desfaz a criação**, e o passo de confirmação aparece
       * do mesmo jeito: a partida existe, e apagá-la para "limpar" destruiria o
       * que deu certo por causa do que não deu. O aviso diz o que ficou pela
       * metade e onde consertar.
       */
      const partida = criada.data
      if (partida && requisitos.length > 0) {
        try {
          for (const requisito of requisitos) {
            await playerService.upsertRequirement(
              selectedCourt.id,
              partida.id,
              requisito.type,
              requisito.params ?? {},
            )
          }
        } catch (err) {
          // A frase é montada, e não delegada ao `mensagemDeErro`: o motivo da
          // API ("Requisito inválido") é útil e insuficiente — sozinho, ele
          // parece dizer que a criação falhou. O que a pessoa precisa saber
          // primeiro é que a partida existe, e onde terminar a configuração.
          setError(
            `A partida foi criada, mas nem todas as regras foram salvas: ${mensagemDeErro(err, 'erro ao salvar a regra')}. Ajuste em "Regras de acesso", nas suas partidas.`,
          )
        }
      }

      setStep(2)
    } catch (err) {
      setError(mensagemDeErro(err, 'Não foi possível criar a partida. Tente de novo.'))
    } finally {
      setSubmitting(false)
    }
  }

  const watchedTotalValue = useWatch({ control, name: 'totalValue' })
  const watchedMaxPlayers = useWatch({ control, name: 'maxPlayers' })
  const watchedDate       = useWatch({ control, name: 'date' })
  const watchedDuration   = useWatch({ control, name: 'durationMinutes' })

  /**
   * A agenda da quadra no dia escolhido (api#443).
   *
   * Antes disto, quem criava partida escolhia quadra e horário às cegas: a
   * recusa por conflito só chegava da api, como 409, depois do formulário
   * inteiro preenchido.
   */
  const agenda = useAgendaDaQuadra(selectedCourt?.id, watchedDate)

  /**
   * A ocupação que cruza o horário escolhido agora, se houver.
   *
   * Recalculada a cada tecla porque é barata — a lista do dia já está em
   * memória, e a conta é uma comparação de intervalos. Nenhuma requisição
   * acontece ao mexer só na hora ou na duração: a agenda é do **dia**.
   */
  const conflitoDeHorario = (() => {
    if (!watchedDate) return null
    const inicio = new Date(watchedDate)
    const fim = fimDaPartida(watchedDate, watchedDuration)
    if (!fim || Number.isNaN(inicio.getTime())) return null
    return conflitoNaAgenda(agenda.ocupacoes, inicio, fim)
  })()
  /**
   * O preço deste horário, perguntado à api (web#475).
   *
   * Só com a api que já cota: sem `precoVariaPorHorario` na quadra, a rota de
   * cotação não existe, e perguntar seria um 404 por tecla.
   */
  const cotacao = useCotacaoDoHorario(
    selectedCourt?.id,
    watchedDate,
    watchedDuration,
    selectedCourt?.precoVariaPorHorario !== undefined,
  )
  const totalCotado = cotacao.cotacao?.total ?? null

  /**
   * O valor total é **sugerido**, e continua sendo de quem organiza (épico api#574).
   *
   * - campo vazio recebe a cotação;
   * - campo digitado à mão não é mexido — quem organiza pode ter combinado
   *   outro valor com o dono;
   * - a cotação nova só reescreve o campo se o valor ainda é o que a própria
   *   tela sugeriu da última vez.
   *
   * O ref guarda essa última sugestão. Comparar com ela, e não com "o campo
   * mudou?", é o que distingue "a tela escreveu 250" de "a pessoa digitou 250".
   */
  const ultimaSugestao = useRef<number | null>(null)
  useEffect(() => {
    if (totalCotado === null) return
    const atual = getValues('totalValue') as unknown
    const vazio = atual === undefined || atual === null || atual === ''
    const aindaESugestao = ultimaSugestao.current !== null && Number(atual) === ultimaSugestao.current
    if (vazio || aindaESugestao) {
      setValue('totalValue', totalCotado)
      ultimaSugestao.current = totalCotado
    }
  }, [totalCotado, getValues, setValue])

  const pricePerPerson = watchedTotalValue && watchedMaxPlayers
    ? valorPorPessoa(watchedTotalValue, Number(watchedMaxPlayers))
    : null

  const selectedSport = sports.find(s => s.id === filterSport)

  // Título e breadcrumb do step 0
  const step0Title =
    !filterSport ? 'Qual modalidade você quer jogar?' :
    !filterPlace ? 'Escolha o espaço' :
    'Escolha a quadra'

  return (
    <>
      <Container>
        <StepIndicator>
          {STEPS.map((label, i) => (
            <div key={label} style={{ display: 'contents' }}>
              <Step $active={step === i} $done={step > i}>
                <StepDot $active={step === i} $done={step > i}>
                  {step > i ? <Check size={15} aria-hidden="true" /> : i + 1}
                </StepDot>
                {label}
              </Step>
              {i < STEPS.length - 1 && <StepLine $done={step > i} />}
            </div>
          ))}
        </StepIndicator>

        {/* ── Etapa 0: Seleção em cascata ── */}
        {step === 0 && (
          <Card>
            <SectionTitle>{step0Title}</SectionTitle>

            {/* Breadcrumb da seleção atual */}
            {filterSport && (
              <BreadcrumbBar>
                <BreadcrumbTag onClick={() => { setFilterSport(''); setFilterPlace(null); setSelectedCourt(null) }}>
                  {selectedSport && <SportIcon icon={selectedSport.icon} fallback={selectedSport.iconFallback} />} {selectedSport?.label}
                  <X size={14} aria-hidden="true" />
                </BreadcrumbTag>
                {filterPlace && (
                  <>
                    <BreadcrumbSep>›</BreadcrumbSep>
                    <BreadcrumbTag onClick={() => { setFilterPlace(null); setSelectedCourt(null) }}>
                      {filterPlace.name}
                      <X size={14} aria-hidden="true" />
                    </BreadcrumbTag>
                  </>
                )}
              </BreadcrumbBar>
            )}

            {loadingCourts ? (
              <LoadingState>Carregando quadras disponíveis...</LoadingState>
            ) : (
              <>
                {/* Sub-etapa A: Escolher Modalidade */}
                {!filterSport && (
                  initialSportOptions.length === 0 ? (
                    <EmptyState icone={<LandPlot size={28} />}>Nenhuma quadra disponível agora. Volte mais tarde.</EmptyState>
                  ) : (
                    <>
                    <SportChipsGrid>
                      {displayedSportOptions.map(s => {
                        const semQuadra = courtsComplete && !courtSports.has(s.id)
                        return (
                        <SportChip
                          key={s.id}
                          type="button"
                          disabled={semQuadra}
                          onClick={() => setFilterSport(s.id)}
                        >
                          <span><SportIcon icon={s.icon} fallback={s.iconFallback} /></span>
                          {s.label}
                          {semQuadra && <RotuloSemQuadra>Sem quadra ainda</RotuloSemQuadra>}
                        </SportChip>
                        )
                      })}
                    </SportChipsGrid>
                    {remainingSportOptions.length > 0 && (
                      <ExpandirModalidades
                        type="button"
                        aria-expanded={showAllSports}
                        onClick={() => setShowAllSports((aberto) => !aberto)}
                      >
                        {showAllSports ? 'Mostrar menos' : 'Ver todas as modalidades'}
                      </ExpandirModalidades>
                    )}
                    </>
                  )
                )}

                {/* Sub-etapa B: Escolher Estabelecimento */}
                {filterSport && !filterPlace && (
                  availablePlaces.length === 0 ? (
                    <EmptyState icone={<LandPlot size={28} />}>Nenhum espaço tem essa modalidade. Escolha outra.</EmptyState>
                  ) : (
                    <PlacesGrid>
                      {availablePlaces.map((place: Place) => {
                        const count = sportCourts.filter(c => c.place?.id === place.id).length
                        return (
                          <PlaceCard key={place.id} onClick={() => handleSelectPlace(place)}>
                            <PlaceName><AlvoDoCartao>{place.name}</AlvoDoCartao></PlaceName>
                            <PlaceAddress>
                              {place.neighborhood && `${place.neighborhood} · `}{place.city}
                            </PlaceAddress>
                            <PlaceCourtCount>
                              {count} quadra{count !== 1 ? 's' : ''} disponível{count !== 1 ? 'is' : ''}
                            </PlaceCourtCount>
                          </PlaceCard>
                        )
                      })}
                    </PlacesGrid>
                  )
                )}

                {/* Sub-etapa C: Escolher Quadra */}
                {filterSport && filterPlace && (
                  <CourtsGrid>
                    {placeCourts.map((court: Court) => (
                      <CourtCard
                        key={court.id}
                        $selected={selectedCourt?.id === court.id}
                        onClick={() => { setSelectedCourt(court); setStep(1) }}
                      >
                        <CourtName>
                          <AlvoDoCartao aria-pressed={selectedCourt?.id === court.id}>{court.name}</AlvoDoCartao>
                        </CourtName>
                        <CourtInfo>
                          {court.place?.name && <div>{court.place.name}</div>}
                          {court.place?.neighborhood && court.place?.city && (
                            <div>{court.place.neighborhood} · {court.place.city}</div>
                          )}
                        </CourtInfo>
                        {/* Sem horário escolhido ainda, a quadra com faixas diz "a partir de" (web#475). */}
                        {seloDePrecoDaQuadra(court) && <SportBadge>{seloDePrecoDaQuadra(court)}</SportBadge>}
                      </CourtCard>
                    ))}
                  </CourtsGrid>
                )}
              </>
            )}

            <Actions>
              <BackButton type="button" onClick={() => navigate('/quero-jogar')}>
                Cancelar
              </BackButton>
            </Actions>
          </Card>
        )}

        {/* ── Etapa 1: Detalhes da partida ── */}
        {step === 1 && (
          <Card>
            <SectionTitle>
              Detalhes da partida em {selectedCourt?.name}
            </SectionTitle>

            {/*
              noValidate como no Register, no ForgotPassword, no ResetPassword e
              no OwnerAccess: sem ele o navegador barra o envio pelos min/max dos
              inputs, o handleSubmit nunca roda e as mensagens escritas aqui do
              lado nunca aparecem — o usuário lê o balão nativo, no idioma do
              navegador e fora do estilo do app.

              Os min/max continuam nos inputs: sem bloquear o envio, eles ainda
              limitam as setas e o seletor de data, que é affordance boa.
            */}
            <Form onSubmit={handleSubmit(onSubmit)} noValidate>
              <NotaDeObrigatorios />
              <Field>
                <Label htmlFor="criar-partida-data">Data e horário<Obrigatorio /></Label>
                <Input
                  id="criar-partida-data"
                  aria-required
                  type="datetime-local"
                  min={MIN_DATE}
                  {...register('date')}
                  $error={!!errors.date}
                />
                {errors.date && <ErrorMsg>{errors.date.message}</ErrorMsg>}
              </Field>

              <Field>
                <Label htmlFor="criar-partida-duracao">Duração (minutos)</Label>
                <Input
                  id="criar-partida-duracao"
                  type="number"
                  min={15}
                  max={480}
                  step={15}
                  placeholder="60"
                  {...register('durationMinutes')}
                  $error={!!errors.durationMinutes}
                />
                {errors.durationMinutes && <ErrorMsg>{errors.durationMinutes.message}</ErrorMsg>}
              </Field>

              {/* Logo abaixo de data e duração, que são os dois campos que a
                  agenda responde — e antes de vagas, valor e Pix, para o
                  conflito aparecer enquanto ainda é barato mudar de ideia. */}
              <AgendaDaQuadra
                ocupacoes={agenda.ocupacoes}
                carregando={agenda.carregando}
                erro={agenda.erro}
                conflito={conflitoDeHorario}
                temData={Boolean(watchedDate)}
              />

              <Row $cols={2}>
                <Field>
                  <Label htmlFor="criar-partida-vagas">Número de vagas<Obrigatorio /></Label>
                  <Input
                    id="criar-partida-vagas"
                    aria-required
                    type="number"
                    min={2}
                    max={50}
                    placeholder="Ex: 10"
                    {...register('maxPlayers')}
                    $error={!!errors.maxPlayers}
                  />
                  {errors.maxPlayers && <ErrorMsg>{errors.maxPlayers.message}</ErrorMsg>}
                </Field>

                <Field>
                  <Label htmlFor="criar-partida-valor">Valor total (R$)<Obrigatorio /></Label>
                  <Input
                    id="criar-partida-valor"
                    aria-required
                    type="number"
                    min={0.01}
                    step="0.01"
                    placeholder="Ex: 100,00"
                    {...register('totalValue')}
                    $error={!!errors.totalValue}
                  />
                  {errors.totalValue && <ErrorMsg>{errors.totalValue.message}</ErrorMsg>}
                  {cotacao.cotacao && (
                    <CotacaoBox role="status">
                      {cotacao.cotacao.total === null ? (
                        <strong>Preço a combinar com o espaço</strong>
                      ) : (
                        <strong>Quadra neste horário: {reaisCurtos(cotacao.cotacao.total)}</strong>
                      )}
                      {/* O detalhamento só quando há mais de um preço: com um só, a linha de cima basta. */}
                      {cotacao.cotacao.total !== null && cotacao.cotacao.detalhamento.length > 1 && (
                        <span>{detalhamentoPorExtenso(cotacao.cotacao.detalhamento)}</span>
                      )}
                      {cotacao.usouDuracaoPadrao && (
                        <span>Cotado para {cotacao.duracaoCotada} minutos, a duração padrão.</span>
                      )}
                    </CotacaoBox>
                  )}
                  {pricePerPerson && (
                    <HintMsg>≈ {pricePerPerson} por pessoa</HintMsg>
                  )}
                </Field>
              </Row>

              <Field>
                <Label htmlFor="criar-partida-pix">Chave Pix<Obrigatorio /></Label>
                <Input
                  aria-required
                  id="criar-partida-pix"
                  placeholder="Sua chave Pix"
                  {...register('pixKey')}
                  $error={!!errors.pixKey}
                />
                {errors.pixKey && <ErrorMsg>{errors.pixKey.message}</ErrorMsg>}
                {/* Os formatos aceitos ficam no texto de apoio, e não no exemplo do campo:
                    a 360px o exemplo saía cortado em "…ou chave" (#511). */}
                <HintMsg>CPF, e-mail, telefone ou chave aleatória. Os jogadores pagarão por essa chave.</HintMsg>
              </Field>

              {/* Quem vê e quem entra (#228). O mesmo componente edita a partida
                  já criada, para as duas telas não divergirem sobre o que cada
                  regra significa. */}
              <ConfiguracaoDeAcesso
                visibilidade={visibilidade}
                aoMudarVisibilidade={setVisibilidade}
                requisitos={requisitos}
                aoMudarRequisitos={setRequisitos}
                times={meusTimes}
                desabilitado={submitting}
                // A quadra já foi escolhida no passo anterior, e é dela que sai
                // o centro do raio da estimativa (#388).
                courtId={selectedCourt?.id}
              />

              {error && (
                <FaixaDeErro role="alert">
                  <TriangleAlert size={14} aria-hidden="true" />
                  {error}
                </FaixaDeErro>
              )}

              <Actions>
                <BackButton type="button" onClick={() => setStep(0)}>
                  <ArrowLeft size={16} aria-hidden="true" /> Voltar
                </BackButton>
                {/* Desabilitado com o conflito à vista logo acima: o aviso da
                    agenda já diz o motivo e o que fazer, e o botão morto sem
                    explicação é que seria o problema. */}
                <NextButton type="submit" disabled={submitting || conflitoDeHorario != null}>
                  {submitting ? 'Criando...' : <><span>Criar partida</span><Check size={16} aria-hidden="true" /></>}
                </NextButton>
              </Actions>
            </Form>
          </Card>
        )}

        {/* ── Etapa 2: Sucesso ── */}
        {step === 2 && (
          <Card>
            <SuccessBox>
              <PartyPopper size={48} aria-hidden="true" />
              <h3>Partida criada!</h3>
              <p>
                Sua partida foi aberta em <strong>{selectedCourt?.name}</strong>.
                Compartilhe com seus amigos para completar as vagas.
              </p>

              {/*
                O erro aparece AQUI também, e não só na etapa 1 (#228).
                A criação pode dar certo e a regra não — o requisito é pendurado
                na partida, que precisa existir antes. Nesse caso a tela avança
                para cá, e um aviso que ficasse na etapa anterior seria um aviso
                que ninguém lê: a pessoa sairia achando que a partida está
                fechada quando ela está aberta para qualquer um.
              */}
              {error && (
                <FaixaDeErro role="alert">
                  <TriangleAlert size={14} aria-hidden="true" />
                  {error}
                </FaixaDeErro>
              )}

              <SuccessActions>
                <SecondaryBtn onClick={() => navigate('/minhas-partidas')}>
                  Ver minhas partidas
                </SecondaryBtn>
                <PrimaryBtn onClick={() => navigate('/quero-jogar')}>
                  Ver todas as partidas
                </PrimaryBtn>
              </SuccessActions>
            </SuccessBox>
          </Card>
        )}

      </Container>
    </>
  )
}
