import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/shell/AuthLayout'
import { Button, Field, useToast } from '@/components/ui'
import { useDemoStore } from '@/store/demoStore'

export default function Accept() {
  const login = useDemoStore((s) => s.login)
  const navigate = useNavigate()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (password.length < 8) next.password = 'Минимум 8 символов'
    if (confirm !== password) next.confirm = 'Пароли не совпадают'
    setErrors(next)
    if (next.password || next.confirm) return
    login()
    toast.success('Приглашение принято')
    navigate('/')
  }

  return (
    <AuthLayout title="Принять приглашение">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <p className="text-sm text-ink-2">Придумайте пароль, чтобы войти в кабинет компании.</p>
        <Field
          label="Пароль"
          type="password"
          autoComplete="new-password"
          placeholder="Минимум 8 символов"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          autoFocus
        />
        <Field
          label="Повторите пароль"
          type="password"
          autoComplete="new-password"
          placeholder="Повторите пароль"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" block>
          Принять приглашение
        </Button>
        <Link to="/login" className="text-center text-sm text-tint hover:underline">
          Перейти ко входу
        </Link>
      </form>
    </AuthLayout>
  )
}
