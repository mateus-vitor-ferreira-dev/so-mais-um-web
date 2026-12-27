import { Sun, Moon, LogOut, Menu, X, Lock } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useThemeMode } from '../../contexts/ThemeContext'
import { LARGURAS } from '../../styles/telas'
import { useAuth } from '../../contexts/AuthContext'
import LogoSvg from '../LogoSvg'
import NotificationBell from '../NotificationBell'
import ContentLoader from '../ContentLoader'
import { prefetchRota } from '../../routes/paginas'
import { papel } from '../../constants/papeis'
import { PageHeaderProvider } from './pageHeader'
import {
  Shell, Sidebar, Logo, LogoIcon, LogoText, LogoName, LogoTagline,
  Divider, Nav, NavItem, NavItemBloqueado, NavBadge,
  UserCard, Avatar, UserInfo, UserName, UserRole,
  ThemeToggleBtn, LogoutBtn,
  Main, Topbar, TopbarRow, TopbarTitle, TopbarSub, TopbarActions, Content, LarguraDoConteudo,
  MobileMenuBtn, MobileOverlay,
  MobileQuickNav, MobileQuickNavLink, MobileQuickNavMenu,
} from './styles'

function getInitials(name = ''): string {
  return name.split(' ').slice(0, 2).map((n) => n[0]?.toUpperCase()).join('')
}

/** Item da barra lateral dos painéis. */
/** Onde o dono assina ou troca de plano — destino do item bloqueado. */
const ROTA_PLANOS = '/owner/plans'

export interface NavItemDef {
  to: string
  label: string
  icon: LucideIcon
  /**
   * Contador exibido à direita; só aparece se > 0.
   *
   * Vem montado por quem constrói o menu (`AdminPanelLayout`,
   * `OwnerPanelLayout`). Até a #356 ele era publicado pela **página** de
   * destino, via `useNavBadge`, e por isso só existia depois de a pessoa já
   * ter aberto a tela que ele deveria anunciar — além de sumir a cada recarga,
   * porque morava num `useState` deste layout.
   */
  badge?: number
  /**
   * O link leva a rota atual no `state` da navegação, como `{ de: '/owner/...' }`.
   *
   * Existe para a conversa de suporte (web#472): a primeira mensagem da visita
   * manda de que tela o dono veio. Opt-in por item, e não em todos os links,
   * porque nenhuma outra tela lê esse dado.
   */
  levaOrigem?: boolean
  /** Insere um separador acima deste item. */
  divider?: boolean
  /** A ação principal da área: botão cheio no menu e círculo na barra do celular. Um por menu. */
  destaque?: boolean
  /** Repassado ao NavLink: exige correspondência exata da rota. */
  end?: boolean
  /**
   * O plano assinado não abre este item. Ele continua no menu, esmaecido e com
   * cadeado, e o clique leva para a tela de planos — esconder faria o dono achar
   * que o produto não tem a funcionalidade.
   */
  bloqueado?: boolean
}

export interface DashboardLayoutProps {
  navItems: NavItemDef[]
  /** Atalhos persistentes no celular. Ausente nos painéis de admin, dono e professor. */
  mobileNavItems?: NavItemDef[]
  tagline: string
  /** A cor da tagline e do papel: um token do tema, para o escuro trocar junto. */
  accent: 'primary' | 'warning'
  /**
   * A segunda linha do cartão do usuário, embaixo do nome. Nos painéis é o
   * papel; na área do jogador, a nota e o selo.
   */
  sobreOUsuario?: ReactNode
}

/**
 * O título da topbar quando a página não publica nenhum: o rótulo do item do
 * menu que casa com a rota, pelo prefixo mais longo. `/torneios/42` fica com
 * "Torneios", e `/owner/places/1/courts` com "Meus Estabelecimentos".
 */
// eslint-disable-next-line react-refresh/only-export-components
export function tituloPadrao(navItems: NavItemDef[], pathname: string): string {
  const casa = navItems
    .filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)
  return casa[0]?.label ?? ''
}

/**
 * Layout compartilhado para os painéis de Admin e Owner.
 *
 * É **rota-pai**: renderiza `<Outlet />` em vez de receber `children`. Assim a
 * sidebar, a topbar e a conexão SSE do sino sobrevivem à troca de rota, em vez
 * de serem destruídas e recriadas por cada página (#197).
 *
 * Título, subtítulo e ações da topbar deixaram de ser props e passaram a ser
 * publicados pela página via `usePageHeader` e `<PageActions>`.
 */
export default function DashboardLayout({
  navItems,
  mobileNavItems,
  tagline,
  accent,
  sobreOUsuario,
}: DashboardLayoutProps) {
  const { isDark, toggleTheme } = useThemeMode()
  const navigate = useNavigate()
  const location = useLocation()
  const { logout, user } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const sidebarRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLDivElement>(null)
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null)
  const mobileQuickNavRef = useRef<HTMLElement>(null)
  const mobileQuickMenuBtnRef = useRef<HTMLButtonElement>(null)
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null)
  const [header, setHeaderState] = useState<{ title: string; sub?: string }>({ title: '' })
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null)

  // Identidade estável: é dependência do efeito em `usePageHeader`. A
  // comparação evita re-render quando a página republica o mesmo título.
  const setHeader = useCallback((title: string, sub?: string) => {
    setHeaderState((anterior) =>
      anterior.title === title && anterior.sub === sub ? anterior : { title, sub },
    )
  }, [])

  const titulo = header.title || tituloPadrao(navItems, location.pathname)

  const headerContext = useMemo(
    () => ({ setHeader, actionsSlot }),
    [setHeader, actionsSlot],
  )

  const fecharMenuMobile = useCallback((devolverFoco = false) => {
    setMobileMenuOpen(false)
    if (devolverFoco) {
      requestAnimationFrame(() => menuTriggerRef.current?.focus())
    }
  }, [])

  const abrirMenuMobile = useCallback((gatilho: HTMLButtonElement) => {
    menuTriggerRef.current = gatilho
    setMobileMenuOpen(true)
  }, [])

  useEffect(() => {
    mainRef.current?.toggleAttribute('inert', mobileMenuOpen)
    mobileQuickNavRef.current?.toggleAttribute('inert', mobileMenuOpen)
    if (!mobileMenuOpen) return

    const sidebar = sidebarRef.current
    const focaveis = () => [...(sidebar?.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ) ?? [])]

    focaveis()[0]?.focus()

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented) return
      const alvo = event.target instanceof Element ? event.target : null
      if (alvo?.closest('[role="dialog"], [aria-modal="true"]')) return

      if (event.key === 'Escape') {
        event.preventDefault()
        fecharMenuMobile(true)
        return
      }

      if (event.key !== 'Tab') return
      const itens = focaveis()
      if (itens.length === 0) return
      const primeiro = itens[0]!
      const ultimo = itens[itens.length - 1]!

      if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault()
        ultimo.focus()
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault()
        primeiro.focus()
      }
    }

    // Virou desktop com a gaveta aberta (tablet girado): sem fechar, o conteúdo
    // seguiria `inert` e já não haveria overlay nem botão para sair.
    const desktop = window.matchMedia(`(min-width: ${LARGURAS.tablet + 1}px)`)
    const aoVirarDesktop = () => { if (desktop.matches) fecharMenuMobile() }

    document.addEventListener('keydown', onKeyDown)
    desktop.addEventListener('change', aoVirarDesktop)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', aoVirarDesktop)
    }
  }, [fecharMenuMobile, mobileMenuOpen])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <Shell>
      {mobileMenuOpen && (
        <MobileOverlay
          type="button"
          aria-label="Fechar menu"
          onClick={() => fecharMenuMobile(true)}
        />
      )}
      <Sidebar ref={sidebarRef} $open={mobileMenuOpen}>
        <Logo>
          <LogoIcon>
            <LogoSvg height={30} />
          </LogoIcon>
          <LogoText>
            <LogoName>Só+1</LogoName>
            <LogoTagline accent={accent}>{tagline}</LogoTagline>
          </LogoText>
        </Logo>

        <Divider />

        <Nav>
          {navItems.map(({ to, label, icon: Icon, badge, divider, end, bloqueado, levaOrigem, destaque }) => (
            <span key={to}>
              {divider && <Divider />}
              {bloqueado ? (
                <NavItemBloqueado
                  type="button"
                  title={`${label} faz parte de outro plano`}
                  onClick={() => {
                    fecharMenuMobile(true)
                    navigate(ROTA_PLANOS)
                  }}
                >
                  <Icon size={18} />
                  {label}
                  <Lock className="cadeado" aria-label="Não incluso no seu plano" />
                </NavItemBloqueado>
              ) : (
                /* `onFocus` junto do hover para quem navega por teclado ter o
                   mesmo ganho — só o mouse deixaria esse usuário de fora. */
                <NavItem
                  to={to}
                  $destaque={destaque}
                  end={!!end}
                  state={levaOrigem ? { de: location.pathname } : undefined}
                  onClick={() => fecharMenuMobile(true)}
                  onMouseEnter={() => prefetchRota(to)}
                  onFocus={() => prefetchRota(to)}
                >
                  <Icon size={18} />
                  {label}
                  {badge != null && badge > 0 && <NavBadge>{badge}</NavBadge>}
                </NavItem>
              )}
            </span>
          ))}

        </Nav>

        <ThemeToggleBtn type="button" onClick={toggleTheme} title={isDark ? 'Modo claro' : 'Modo escuro'}>
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
          {isDark ? 'Modo claro' : 'Modo escuro'}
        </ThemeToggleBtn>

        <LogoutBtn onClick={handleLogout}>
          <LogOut size={16} />
          Sair da conta
        </LogoutBtn>

        {user && (
          <UserCard onClick={() => navigate('/perfil')} title="Editar perfil">
            <Avatar>{getInitials(user.name)}</Avatar>
            <UserInfo>
              <UserName>{user.name}</UserName>
              <UserRole accent={sobreOUsuario ? undefined : accent}>{sobreOUsuario ?? papel(user.role).label}</UserRole>
            </UserInfo>
          </UserCard>
        )}
      </Sidebar>

      <Main ref={mainRef}>
        <Topbar>
          <TopbarRow>
            {!mobileNavItems && (
              <MobileMenuBtn
                ref={mobileMenuBtnRef}
                type="button"
                aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
                aria-expanded={mobileMenuOpen}
                onClick={(evento) => {
                  if (mobileMenuOpen) fecharMenuMobile(true)
                  else abrirMenuMobile(evento.currentTarget)
                }}
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </MobileMenuBtn>
            )}
            <div className="page-heading">
              <TopbarTitle>{titulo}</TopbarTitle>
              {header.title && header.sub && <TopbarSub>{header.sub}</TopbarSub>}
            </div>
            <TopbarActions>
              <NotificationBell />
              {/* Alvo do portal de `<PageActions>`. `display: contents` faz os
                  filhos virarem itens do flex de TopbarActions, preservando o
                  espaçamento que existia quando as ações vinham por prop. */}
              <span ref={setActionsSlot} className="acoes-da-pagina" style={{ display: 'contents' }} />
            </TopbarActions>
          </TopbarRow>
        </Topbar>

        <Content $comBarraInferior={Boolean(mobileNavItems)}>
          <PageHeaderProvider value={headerContext}>
            <LarguraDoConteudo>
              <Suspense fallback={<ContentLoader />}>
                <Outlet />
              </Suspense>
            </LarguraDoConteudo>
          </PageHeaderProvider>
        </Content>
      </Main>

      {mobileNavItems && (
        <MobileQuickNav ref={mobileQuickNavRef} aria-label="Navegação rápida">
          {mobileNavItems.map(({ to, label, icon: Icon, end, destaque }) => (
            <MobileQuickNavLink key={to} to={to} end={Boolean(end)} $destaque={destaque}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </MobileQuickNavLink>
          ))}
          <MobileQuickNavMenu
            ref={mobileQuickMenuBtnRef}
            type="button"
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
            onClick={(evento) => {
              if (mobileMenuOpen) fecharMenuMobile(true)
              else abrirMenuMobile(evento.currentTarget)
            }}
          >
            {mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span>Menu</span>
          </MobileQuickNavMenu>
        </MobileQuickNav>
      )}
    </Shell>
  )
}
