import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthLayout } from '@/components/shell/AuthLayout'
import { Button, Field } from '@/components/ui'

export default function Forgot() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Введите корректный email')
      return
    }
    setError(null)
    setSent(true)
  }

  if (sent) {
    return (
      <AuthLayout title="Проверьте почту">
        <div className="flex flex-col gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-[var(--chip-success-bg)] text-[var(--chip-success)]">
            <MailCheck size={26} />
          </span>
          <p className="text-[15px] text-ink-2">
            Если аккаунт с адресом <span className="font-semibold text-ink">{email.trim()}</span> существует, мы отправили на него ссылку для сброса пароля. В демо письмо не отправляется.
          </p>
          <Link to="/login" className="text-sm font-medium text-tint hover:underline">
            Вернуться ко входу
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Восстановление доступа">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <p className="text-sm text-ink-2">Укажите рабочую почту, мы отправим ссылку для создания нового пароля.</p>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@company.ru"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(null)
          }}
          error={error}
          autoFocus
        />
        <Button type="submit" block>
          Отправить ссылку
        </Button>
        <Link to="/login" className="text-center text-sm text-tint hover:underline">
          Вернуться ко входу
        </Link>
      </form>
    </AuthLayout>
  )
}
