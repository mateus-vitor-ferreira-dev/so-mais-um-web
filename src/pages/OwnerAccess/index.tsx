import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '../../contexts/AuthContext'
import * as authService from '../../services/auth'
import { mensagemDeErro } from '../../utils/apiError'
import {
  Page, HeroCol, HeroLogo, HeroTitle, HeroSub, BenefitsList, BenefitItem,
  FormCol, Card, CardHead, CardTitle, CardSub,
  Tabs, Tab, Form, Field, Row, Label, Input, ErrorMsg, SubmitBtn, ForgotLink,
  LockBadge,
} from './styles'
import { NotaDeObrigatorios, Obrigatorio } from '../../components/CampoObrigatorio'

const BENEFITS = [
  'Agenda e gestão do espaço',
  'Quadras e horários ilimitados',
  'Solicitações de jogadores no painel',
  'Números e histórico de partidas',
  // Era 'Suporte prioritário', que ninguém sabia medir. Agora é o que existe:
  // a conversa com a equipe dentro do painel (web#472, épico api#570).
  'Suporte direto pelo painel',
]

const loginSchema = yup.object({
  email:    yup.string().email('E-mail inválido').required('Obrigatório'),
  password: yup.string().required('Obrigatório'),
})

const registerSchema = yup.object({
  name:            yup.string().min(2, 'Mínimo 2 caracteres').required('Obrigatório'),
  password:        yup.string().min(6, 'Mínimo 6 caracteres').required('Obrigatório'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('password')], 'Senhas não coincidem')
    .required('Obrigatório'),
})

export default function OwnerAccess() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login, registerOwner, logout } = useAuth()

  const inviteToken = searchParams.get('convite')

  const [status, setStatus]         = useState('loading') // 'loading' | 'invalid' | 'ready'
  const [inviteEmail, setInviteEmail] = useState('')
  const [cortesia, setCortesia]     = useState<authService.InviteInfo['cortesia']>(null)
  const [tab, setTab]               = useState('register')

  const loginForm = useForm({ resolver: yupResolver(loginSchema) })
  const regForm   = useForm({ resolver: yupResolver(registerSchema) })

  useEffect(() => {
    if (!inviteToken) {
      setStatus('invalid')
      return
    }
    authService.verifyInvite(inviteToken)
      .then((res) => {
        setInviteEmail(res.data.email)
        setCortesia(res.data.cortesia ?? null)
        setStatus('ready')
      })
      .catch(() => setStatus('invalid'))
  }, [inviteToken])

  async function onLogin(data: { email: string; password: string }) {
    loginForm.clearErrors()
    try {
      const res = await login(data)
      const role = res.data.user.role
      if (role !== 'OWNER' && role !== 'ADMIN') {
        await logout()
        loginForm.setError('root', { message: 'Esta conta não tem acesso ao portal de parceiros.' })
        return
      }
      navigate('/owner')
    } catch (err) {
      const msg = mensagemDeErro(err, 'Credenciais inválidas.')
      loginForm.setError('root', { message: msg })
    }
  }

  async function onRegister(data: { name: string; password: string; confirmPassword: string }) {
    regForm.clearErrors()
    try {
      await registerOwner({ ...data, inviteToken: inviteToken ?? '' })
      navigate('/owner')
    } catch (err) {
      const msg = mensagemDeErro(err, 'Erro ao criar conta. Tente novamente.')
      regForm.setError('root', { message: msg })
    }
  }

  return (
    <Page>
      <HeroCol>
        <HeroLogo>
          Só+1
          <span>Portal de Parceiros</span>
        </HeroLogo>
        <HeroTitle>Encha a agenda. Organize o espaço.</HeroTitle>
        <HeroSub>
          Cadastre seu espaço, organize as quadras e receba solicitações de jogadores.
        </HeroSub>
        <BenefitsList>
          {BENEFITS.map((b) => <BenefitItem key={b}>{b}</BenefitItem>)}
        </BenefitsList>
      </HeroCol>

      <FormCol>
        <Card>
          {status === 'loading' && (
            <CardHead>
              <CardTitle>Verificando convite…</CardTitle>
              <CardSub>Aguarde um momento.</CardSub>
            </CardHead>
          )}

          {status === 'invalid' && (
            <CardHead>
              <CardTitle>Convite inválido</CardTitle>
              <CardSub>
                Este link é inválido ou expirou. Peça um novo convite à equipe Só+1.
              </CardSub>
            </CardHead>
          )}

          {status === 'ready' && (
            <>
              <CardHead>
                <CardTitle>Portal de Parceiros</CardTitle>
                <CardSub>Convite verificado para <strong>{inviteEmail}</strong>.</CardSub>
              </CardHead>

              <LockBadge>
                {/* O convite da cortesia por e-mail (web#503): a conta nasce com
                    ela, e é a primeira coisa que quem chegou pelo e-mail quer ver
                    confirmada. */}
                {cortesia
                  ? `Convite válido. A conta recebe ${cortesia.dias} ${cortesia.dias === 1 ? 'dia' : 'dias'} de cortesia no plano ${cortesia.planoNome}, contados a partir do cadastro.`
                  : 'Convite válido. Bem-vindo ao portal de parceiros.'}
              </LockBadge>

              <Tabs>
                <Tab $active={tab === 'register'} onClick={() => { setTab('register'); regForm.reset(); }}>
                  Criar conta
                </Tab>
                <Tab $active={tab === 'login'}    onClick={() => { setTab('login');    loginForm.reset(); }}>
                  Já tenho conta
                </Tab>
              </Tabs>

              {tab === 'register' ? (
                <Form onSubmit={regForm.handleSubmit(onRegister)} noValidate>
                  <NotaDeObrigatorios />
                  <Field>
                    <Label htmlFor="parceiro-email-do-convite">E-mail (do convite)</Label>
                    <Input id="parceiro-email-do-convite" value={inviteEmail} disabled />
                  </Field>

                  <Field>
                    <Label htmlFor="owner-register-name">Nome completo<Obrigatorio /></Label>
                    <Input
                      id="owner-register-name"
                      {...regForm.register('name')}
                      placeholder="Ex: João da Silva"
                      $error={!!regForm.formState.errors.name}
                      aria-required="true"
                    />
                    {regForm.formState.errors.name && (
                      <ErrorMsg>{regForm.formState.errors.name.message}</ErrorMsg>
                    )}
                  </Field>

                  <Row>
                    <Field>
                      <Label htmlFor="owner-register-password">Senha<Obrigatorio /></Label>
                      <Input
                        id="owner-register-password"
                        {...regForm.register('password')}
                        type="password"
                        placeholder="6+ caracteres"
                        $error={!!regForm.formState.errors.password}
                        aria-required="true"
                      />
                      {regForm.formState.errors.password && (
                        <ErrorMsg>{regForm.formState.errors.password.message}</ErrorMsg>
                      )}
                    </Field>
                    <Field>
                      <Label htmlFor="owner-register-confirm">Confirmar senha<Obrigatorio /></Label>
                      <Input
                        id="owner-register-confirm"
                        {...regForm.register('confirmPassword')}
                        type="password"
                        placeholder="Repita a senha"
                        $error={!!regForm.formState.errors.confirmPassword}
                        aria-required="true"
                      />
                      {regForm.formState.errors.confirmPassword && (
                        <ErrorMsg>{regForm.formState.errors.confirmPassword.message}</ErrorMsg>
                      )}
                    </Field>
                  </Row>

                  {regForm.formState.errors.root && (
                    <ErrorMsg>{regForm.formState.errors.root.message}</ErrorMsg>
                  )}

                  <SubmitBtn type="submit" disabled={regForm.formState.isSubmitting}>
                    {regForm.formState.isSubmitting ? 'Criando conta…' : 'Criar conta'}
                  </SubmitBtn>
                </Form>
              ) : (
                <Form onSubmit={loginForm.handleSubmit(onLogin)} noValidate>
                  <Field>
                    <Label htmlFor="owner-login-email">E-mail</Label>
                    <Input
                      id="owner-login-email"
                      {...loginForm.register('email')}
                      type="email"
                      placeholder="seu@email.com"
                      $error={!!loginForm.formState.errors.email}
                      aria-required="true"
                    />
                    {loginForm.formState.errors.email && (
                      <ErrorMsg>{loginForm.formState.errors.email.message}</ErrorMsg>
                    )}
                  </Field>

                  <Field>
                    <Label htmlFor="owner-login-password">Senha</Label>
                    <Input
                      id="owner-login-password"
                      {...loginForm.register('password')}
                      type="password"
                      placeholder="Sua senha"
                      $error={!!loginForm.formState.errors.password}
                      aria-required="true"
                    />
                    {loginForm.formState.errors.password && (
                      <ErrorMsg>{loginForm.formState.errors.password.message}</ErrorMsg>
                    )}
                    <ForgotLink type="button" onClick={() => navigate('/esqueci-senha')}>
                      Esqueci minha senha
                    </ForgotLink>
                  </Field>

                  {loginForm.formState.errors.root && (
                    <ErrorMsg>{loginForm.formState.errors.root.message}</ErrorMsg>
                  )}

                  <SubmitBtn type="submit" disabled={loginForm.formState.isSubmitting}>
                    {loginForm.formState.isSubmitting ? 'Entrando…' : 'Entrar no painel'}
                  </SubmitBtn>
                </Form>
              )}
            </>
          )}
        </Card>
      </FormCol>
    </Page>
  )
}
