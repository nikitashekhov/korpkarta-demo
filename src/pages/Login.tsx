import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/shell/AuthLayout'
import { Button, Field, useToast } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'

export default function Login() {
  const login = useDemoStore((s) => s.login)
  const navigate = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()
    const next: typeof errors = {}
    if (trimmed && !/^\S+@\S+\.\S+$/.test(trimmed)) next.email = 'Введите корректный email'
    setErrors(next)
    if (next.email) return

    // Demo: any password works. A known member email logs in as that member,
    // anything else (including empty fields) logs in as the owner.
    const member = useDemoStore
      .getState()
      .members.find((m) => m.email.toLowerCase() === trimmed && m.status !== 'disabled')
    login(member?.id)
    toast.success('Добро пожаловать!')
    navigate('/')
  }

  return (
    <AuthLayout title="Вход">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@company.ru"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          autoFocus
        />
        <Field
          label="Пароль"
          type="password"
          autoComplete="current-password"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Button type="submit" block className="mt-2">
          Войти
        </Button>
        <Link to="/forgot" className="text-center text-sm text-tint hover:underline">
          Забыли пароль?
        </Link>
        <p className="text-center text-xs text-ink-3">
          Демо-кабинет: подойдет любой пароль. Без email вы войдете как владелец.
        </p>
      </form>
    </AuthLayout>
  )
}
