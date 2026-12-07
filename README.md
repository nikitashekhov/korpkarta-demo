# Корпкарта — зарубежная карта и сервисы для сотрудников

Работает полностью на мок-данных в `localStorage`. Позже сюда можно подключить API Payholder Hub.

## Запуск

```bash
npm install
npm install --no-save @rolldown/binding-darwin-arm64@1.3.4   # если Vite/rolldown ругается на native binding
npm run dev
```

Откройте http://127.0.0.1:5173/

## Что внутри

| Раздел | Путь | Возможности |
|---|---|---|
| Обзор | `/` | Баланс, карты, подписки, тур |
| Сотрудники | `/employees` | Приглашение, создание, лимиты, СБП |
| Карты | `/cards` | Выпуск, пополнение, заморозка, реквизиты |
| Транзакции | `/transactions` | Фильтры, CSV/XLSX |
| Счет | `/account` | Счета в ₽, автозачисление в демо |
| Claude | `/claude` | Каталог SKU, заказ и продление аккаунтов |
| Коды | `/codes` | Пустой список (как в демо) |
| FAQ | `/faq` | 45 вопросов из оригинала |
| Поддержка | `/support` | Чат с автоответом |

## Хранение

- `korpkarta-business.demo.v1` — состояние кабинета
- `korpkarta-business.session` — сессия
- `korpkarta-business.theme` — `light` / `dark`
- `korpkarta-business.tour-seen.*` — тур пройден

Кнопка «Сбросить демо» пересоздаёт seed.

## Стек

Vite · React 19 · TypeScript · Tailwind 4 · Zustand · React Router

## Дальше: Payholder Hub

Слой данных сейчас в `src/store/demoStore.ts`. Для боевого API достаточно заменить экшены стора на вызовы Hub, сохранив UI.
