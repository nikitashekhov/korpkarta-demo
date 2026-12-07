import clsx from 'clsx'
import { Headphones, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PageTitle } from '@/components/shell/PageTitle'
import { Button } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { useDemoStore } from '@/store/demoStore'

export default function Support() {
  const messages = useDemoStore((s) => s.support)
  const addSupportMessage = useDemoStore((s) => s.addSupportMessage)
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  const send = () => {
    if (!text.trim()) return
    addSupportMessage(text)
    setText('')
  }

  return (
    <>
      <PageTitle sub="Ответим на вопросы по картам, балансу и счетам. В демо ответы автоматические">
        Поддержка
      </PageTitle>

      <section className="panel flex h-[calc(100dvh-280px)] min-h-[420px] flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-tint-soft text-tint">
                  <Headphones size={24} />
                </span>
                <h2 className="mt-4 text-lg font-bold">Сообщений пока нет</h2>
                <p className="mt-1 text-sm text-ink-2">Напишите нам, и мы ответим в этом чате.</p>
              </div>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {messages.map((m) => {
                const own = m.from === 'user'
                return (
                  <li key={m.id} className={clsx('flex', own ? 'justify-end' : 'justify-start')}>
                    <div className={clsx('flex max-w-[85%] flex-col gap-1 sm:max-w-[70%]', own ? 'items-end' : 'items-start')}>
                      {!own && <span className="px-1 text-xs font-medium text-ink-3">Поддержка Корпкарты</span>}
                      <div
                        className={clsx(
                          'whitespace-pre-wrap break-words rounded-[18px] px-4 py-2.5 text-[15px] leading-snug',
                          own
                            ? 'rounded-br-md bg-tint text-tint-contrast'
                            : 'rounded-bl-md bg-fill text-ink',
                        )}
                      >
                        {m.text}
                      </div>
                      <span className="px-1 text-[11px] text-ink-4">{formatDate(m.createdAt, 'time')}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="flex items-end gap-3 border-t border-line p-3 sm:p-4"
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
            rows={1}
            placeholder="Напишите сообщение"
            aria-label="Сообщение"
            className="max-h-36 min-h-12 flex-1 resize-none rounded-control border border-transparent bg-fill-soft px-3.5 py-3 text-[15px] outline-none transition-colors [field-sizing:content] placeholder:text-ink-4 focus:border-tint focus:bg-transparent"
          />
          <Button type="submit" disabled={!text.trim()} aria-label="Отправить" className="h-12">
            <SendHorizontal size={18} />
            <span className="hidden sm:inline">Отправить</span>
          </Button>
        </form>
      </section>
      <p className="mt-3 px-1 text-xs text-ink-3">Enter — отправить, Shift+Enter — новая строка.</p>
    </>
  )
}
