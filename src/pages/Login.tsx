import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/shell/AuthLayout'
import { Button, Field, useToast } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'

/** Demo cabinet unlock code. */
export const DEMO_PIN = '4321'

export default function Login() {
  const login = useDemoStore((s) => s.login)
  const session = useDemoStore((s) => s.session)
  const navigate = useNavigate()
  const toast = useToast()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)

  if (session) return <Navigate to="/" replace />

  const tryUnlock = (value: string) => {
    if (value.length !== 4 || submitting.current) return
    if (value !== DEMO_PIN) {
      setError('Неверный PIN')
      setPin('')
      return
    }
    submitting.current = true
    setError(null)
    login()
    toast.success('Добро пожаловать!')
    navigate('/')
  }

  const onChange = (raw: string) => {
    const next = raw.replace(/\D/g, '').slice(0, 4)
    setPin(next)
    setError(null)
    if (next.length === 4) tryUnlock(next)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pin.length < 4) {
      setError('Введите 4 цифры')
      return
    }
    tryUnlock(pin)
  }

  return (
    <AuthLayout title="Вход" brand={false}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field
          label="PIN-код"
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={4}
          placeholder="••••"
          value={pin}
          onChange={(e) => onChange(e.target.value)}
          error={error}
          autoFocus
          className="[&_input]:tracking-[0.4em] [&_input]:text-center"
        />
        <Button type="submit" block className="mt-2" disabled={pin.length < 4}>
          Войти
        </Button>
        <p className="text-center text-xs text-ink-3">Демо-кабинет: введите PIN из 4 цифр</p>
      </form>
    </AuthLayout>
  )
}
