import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import AuthLayout from '../../components/AuthLayout'
import { NotaDeObrigatorios, Obrigatorio } from '../../components/CampoObrigatorio'
import PasswordInput from '../../components/PasswordInput'
import * as authService from '../../services/auth'
import { mensagemDeErro } from '../../utils/apiError'
import {
  FormTitle, FormSubtitle,
  Form, Field, Label, ErrorMsg,
  SubmitButton, SwitchText,
} from '../Register/styles'

const schema = yup.object({
  newPassword:     yup.string().min(6, 'Mínimo 6 caracteres').required('Obrigatório'),
  confirmPassword: yup.string()
    .oneOf([yup.ref('newPassword')], 'Senhas não coincidem')
    .required('Obrigatório'),
})

type FormularioValores = yup.InferType<typeof schema>

export default function ResetPassword() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<FormularioValores>({ resolver: yupResolver(schema) })

  async function onSubmit({ newPassword, confirmPassword }: FormularioValores) {
    try {
      await authService.resetPassword(token ?? '', newPassword, confirmPassword)
    } catch (err) {
      const msg = mensagemDeErro(err, 'Link inválido ou expirado. Solicite um novo.')
      setError('root', { message: msg })
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <FormTitle>Link inválido</FormTitle>
        <FormSubtitle>Este link é inválido ou expirou.</FormSubtitle>
        <SwitchText>
          <button onClick={() => navigate('/esqueci-senha')}>Solicitar novo link</button>
        </SwitchText>
      </AuthLayout>
    )
  }

  if (isSubmitSuccessful) {
    return (
      <AuthLayout>
        <FormTitle>Senha redefinida</FormTitle>
        <FormSubtitle>Sua nova senha está pronta. Agora você pode entrar.</FormSubtitle>
        <SubmitButton type="button" onClick={() => navigate('/login')}>
          Ir para o login
        </SubmitButton>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <FormTitle>Nova senha</FormTitle>
      <FormSubtitle>Escolha uma senha segura para sua conta.</FormSubtitle>

      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        <NotaDeObrigatorios />
        <Field>
          <Label htmlFor="reset-new-password">Nova senha<Obrigatorio /></Label>
          <PasswordInput
            id="reset-new-password"
            {...register('newPassword')}
            placeholder="6+ caracteres"
            $error={!!errors.newPassword}
            aria-required="true"
          />
          {errors.newPassword && <ErrorMsg>{errors.newPassword.message}</ErrorMsg>}
        </Field>
        <Field>
          <Label htmlFor="reset-confirm-password">Confirmar nova senha<Obrigatorio /></Label>
          <PasswordInput
            id="reset-confirm-password"
            {...register('confirmPassword')}
            placeholder="Repita a nova senha"
            $error={!!errors.confirmPassword}
            aria-required="true"
          />
          {errors.confirmPassword && <ErrorMsg>{errors.confirmPassword.message}</ErrorMsg>}
        </Field>

        {errors.root && <ErrorMsg>{errors.root.message}</ErrorMsg>}

        <SubmitButton type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Redefinir senha'}
        </SubmitButton>
      </Form>
    </AuthLayout>
  )
}
