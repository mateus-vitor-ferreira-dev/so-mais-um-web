import { useState, useEffect } from 'react'
import { usePageHeader } from '../../../components/DashboardLayout/pageHeader'
import { Check, CreditCard, Loader2, MapPin, Shield, CalendarCheck, Bell, BarChart3 } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useSubscription } from '../../../hooks/useSubscription'
import { ownerService } from '../../../services/ownerService'
import { formatarPrecoCentavos } from '../../../utils/formatCurrency'
import { ROTULOS_DE_FUNCIONALIDADE, INCLUSO_EM_TODO_PLANO } from '../../../constants/planFeatures'
import TempoNaAgenda from '../../../components/TempoNaAgenda'
import { contagem } from '../../../utils/plural'
import { Container, Grid, Card, PlanHighlight, RowList, PrimaryButton, Badge, StatsGrid, StatCard, StatIcon, StatInfo, StatValue, StatLabel, ConviteEstatisticas, PassosList } from './styles'
import type { OwnerStats, SubscriptionStatus } from '../../../types/api'
import { dataCurta } from '../../../utils/datas'

const STATUS_LABEL: Record<string, string> = {
  active:    'Ativo',
  trialing:  'Trial',
  past_due:  'Vencida',
  canceled:  'Cancelada',
  inactive:  'Inativo',
}

interface Passo {
  titulo: string
  descricao: string
  descricaoFeito: string
  feito: boolean
  destino: string
}

/**
 * A ordem em que um dono novo consegue chegar a algum lugar (#404).
 *
 * Não é uma lista de links: é a dependência real entre as três coisas. Sem
 * espaço cadastrado não há onde pôr quadra, e sem quadra o plano não abre nada
 * — assinar antes disso é pagar por uma arena vazia.
 *
 * O passo da quadra aponta para `/owner/places` e não para a tela de quadras:
 * `places/:placeId/courts` exige o id do espaço, e o dashboard não o tem — o
 * `usage` traz contagem, não identificador. A lista de espaços é o caminho real
 * de qualquer forma, porque é lá que se escolhe de qual espaço é a quadra.
 */
function passosDeQuemNaoAssinou(sub: SubscriptionStatus | null): Passo[] {
  const espacos = sub?.usage?.estabelecimentos ?? 0
  const quadras = sub?.usage?.quadras ?? 0

  return [
    {
      titulo: 'Cadastre seu espaço',
      descricao: 'A arena, o endereço e o horário de funcionamento.',
      descricaoFeito: espacos === 1 ? '1 espaço cadastrado.' : `${espacos} espaços cadastrados.`,
      feito: espacos > 0,
      destino: '/owner/places',
    },
    {
      titulo: 'Cadastre uma quadra',
      descricao: 'É a quadra que recebe partida — o espaço sozinho não aparece para o jogador.',
      descricaoFeito: quadras === 1 ? '1 quadra cadastrada.' : `${quadras} quadras cadastradas.`,
      feito: quadras > 0,
      destino: '/owner/places',
    },
    {
      titulo: 'Escolha seu plano',
      descricao: 'Compare preços e o que cada plano abre.',
      // Este card só existe sem assinatura, então o passo nunca chega aqui
      // marcado. O texto existe para o dia em que ele for reaproveitado.
      descricaoFeito: 'Assinatura ativa.',
      feito: false,
      destino: '/owner/plans',
    },
  ]
}

export default function OwnerDashboard() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [stats, setStats] = useState<OwnerStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const { sub, loading, erro, tentarNovamente, temFuncionalidade } = useSubscription()

  useEffect(() => {
    const payment = searchParams.get('payment')
    if (payment === 'success')   toast.success('Pagamento realizado com sucesso!')
    if (payment === 'cancelled') toast.warning('Pagamento cancelado.')
  }, [searchParams])

  useEffect(() => {
    ownerService.getStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setStatsLoading(false))
  }, [])

  const isActive = sub?.status === 'active' || sub?.status === 'trialing'
  const nomePlano = sub?.plan?.nome ?? 'Nenhum plano ativo'

  // "Minha Assinatura" era o título de quando a página só tinha o plano (web#491).
  usePageHeader("Visão geral", "Seus números, a agenda do dia e a sua assinatura.")

  return (
    <>
      <Container>
        {/* Estatística é funcionalidade de plano (api#278). Sem ela, no lugar dos
            números vai o convite — mostrar quatro traços deixaria o dono achando
            que o painel quebrou. */}
        {erro || temFuncionalidade('ESTATISTICAS') ? (
        <StatsGrid>
          {[
            { icon: MapPin,       color: '#3b82f6', label: 'Estabelecimentos', value: stats?.totalPlaces  ?? '—' },
            { icon: Shield,       color: '#22c55e', label: 'Quadras',          value: stats?.totalCourts  ?? '—' },
            { icon: CalendarCheck,color: '#f59e0b', label: 'Partidas ativas',  value: stats?.activeEvents ?? '—' },
            { icon: Bell,         color: '#ef4444', label: 'Solicitações pendentes', value: stats?.pendingRequests ?? '—' },
          ].map(({ icon: Icon, color, label, value }) => (
            <StatCard key={label}>
              <StatIcon $color={color}><Icon size={20} /></StatIcon>
              <StatInfo>
                <StatValue>{statsLoading ? '—' : value}</StatValue>
                <StatLabel>{label}</StatLabel>
              </StatInfo>
            </StatCard>
          ))}
        </StatsGrid>
        ) : (
          <ConviteEstatisticas>
            <BarChart3 size={20} />
            <div>
              <strong>Estatísticas do espaço fazem parte de outro plano</strong>
              <p>Veja quantas partidas acontecem nas suas quadras, e quantas solicitações estão esperando.</p>
            </div>
            <PrimaryButton onClick={() => navigate('/owner/plans')}>Ver planos</PrimaryButton>
          </ConviteEstatisticas>
        )}

        {/* A agenda do dia com o tempo (web#477). Não depende de plano: é a agenda
            que o dono já tem, com a previsão de cada hora por cima. */}
        <TempoNaAgenda />

        <Grid>
          <Card>
            <h2>Seu Plano Atual</h2>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
                <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
              </div>
            ) : erro ? (
              <ConviteEstatisticas>
                <BarChart3 size={20} />
                <div>
                  <strong>Não foi possível verificar seu plano agora</strong>
                  <p>Tente novamente para carregar os dados da sua assinatura.</p>
                </div>
                <PrimaryButton onClick={tentarNovamente}>Tentar de novo</PrimaryButton>
              </ConviteEstatisticas>
            ) : (
              <>
                <PlanHighlight>
                  <div className="header">
                    <h3>{nomePlano}</h3>
                    <Badge $status={sub?.status || 'inactive'}>
                      {(sub?.status && STATUS_LABEL[sub.status]) || 'Inativo'}
                    </Badge>
                  </div>
                  {sub?.plan && (
                    <div className="price">{formatarPrecoCentavos(sub.plan.precoCentavos)} / mês</div>
                  )}
                </PlanHighlight>
                <RowList>
                  {sub?.currentPeriodEnd && (
                    <div className="row">
                      <span className="label">Próximo Vencimento</span>
                      <span className={isActive ? 'value' : 'value vencida'}>
                        {dataCurta(sub.currentPeriodEnd)}
                      </span>
                    </div>
                  )}
                  {/* Sem "de N": nenhum plano tem teto desde a api#278. O número
                      continua aqui porque é o tamanho do espaço, não uma cota. */}
                  <div className="row">
                    <span className="label">Quadras</span>
                    <span className="value">{contagem(sub?.usage?.quadras ?? 0, 'cadastrada', 'cadastradas')}</span>
                  </div>
                  <div className="row">
                    <span className="label">Estabelecimentos</span>
                    <span className="value">{contagem(sub?.usage?.estabelecimentos ?? 0, 'cadastrado', 'cadastrados')}</span>
                  </div>
                </RowList>
                <PrimaryButton onClick={() => navigate('/owner/plans')}>
                  <CreditCard size={16} /> {isActive ? 'Comparar ou trocar plano' : 'Ver planos e assinar'}
                </PrimaryButton>
              </>
            )}
          </Card>

          <Card>
            <h2>{sub?.plan ? 'O que seu plano abre' : 'Próximos passos'}</h2>
            {sub?.plan ? <RowList>
              {/* O que todo degrau inclui vem primeiro, e depois o que este abre.
                  Listar só as funcionalidades faria o Básico parecer um plano vazio,
                  quando ele é o de entrada — cadastrar a arena e receber partidas não
                  depende de funcionalidade nenhuma. */}
              {[
                ...INCLUSO_EM_TODO_PLANO,
                ...sub.plan.funcionalidades.map(f => ROTULOS_DE_FUNCIONALIDADE[f]),
              ].map(item => (
                <div className="row item" key={item}>
                  <span className="check" aria-hidden="true"><Check size={15} /></span>
                  <span className="value">{item}</span>
                </div>
              ))}
            </RowList> : (
              /* O estado de cada passo sai do `usage` da assinatura, e não das
                 `stats` do topo: `getStats` responde 403 quando o plano não abre
                 ESTATISTICAS, e quem ainda não assinou é exatamente quem cai
                 nesse 403 — os passos ficariam todos "pendentes" para alguém que
                 já cadastrou o espaço. O `usage` vem junto do status e não
                 depende de funcionalidade nenhuma. */
              <PassosList>
                {passosDeQuemNaoAssinou(sub).map((passo, indice) => (
                  <li key={passo.titulo} data-feito={String(passo.feito)}>
                    <button type="button" onClick={() => navigate(passo.destino)}>
                      <span className="marcador" aria-hidden="true">
                        {passo.feito ? <Check size={14} /> : indice + 1}
                      </span>
                      <span>
                        <strong>{passo.titulo}</strong>
                        <p>{passo.feito ? passo.descricaoFeito : passo.descricao}</p>
                      </span>
                    </button>
                  </li>
                ))}
              </PassosList>
            )}
          </Card>
        </Grid>
      </Container>
    </>
  )
}
