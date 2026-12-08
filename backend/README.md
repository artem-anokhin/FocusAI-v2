# FocusAI API

FastAPI + SQLAlchemy 2 + PostgreSQL. Optional accounts, encrypted backups, AI-reply feedback and team statistics.
The app keeps working without it: data stays on the phone unless the person creates an account.

## Архитектура
```
Телефон (PWA, IndexedDB) ──┬── AI proxy (ai-proxy/) ── Meta Model API
                           └── FocusAI API (backend/) ── PostgreSQL
```

| Метод | Путь | Что делает | Доступ |
|---|---|---|---|
| POST | `/auth/register`, `/auth/login` | аккаунт, JWT | открыт, с лимитом попыток |
| GET / DELETE | `/auth/me` | профиль / удалить аккаунт и все копии | токен |
| POST | `/auth/logout-everywhere` | отозвать все токены | токен |
| POST / GET | `/backups`, `/backups/latest` | сохранить и получить копию (хранятся 5 последних) | токен |
| POST | `/feedback` | оценка ответа ИИ: без текста и без связи с человеком | открыт, с лимитом |
| GET | `/admin`, `/admin/stats` | страница и данные статистики | `X-Admin-Token` |
| GET | `/health`, `/docs` | проверка базы, Swagger | открыт |

## Безопасность
- Пароль не покидает телефон. Из него PBKDF2-SHA256 (310 000 итераций) выводит два разных ключа: для входа и для шифрования.
- Копия шифруется AES-256-GCM на устройстве. Сервер не может её прочитать; забытый пароль восстановить нельзя.
- Ключ входа хранится только как argon2-хеш. Неизвестный email и неверный пароль отвечают одинаково.
- Лимиты попыток лежат в базе (работают на нескольких serverless-инстансах); IP и email — только как SHA-256.
- JWT на 30 дней с `token_version` для отзыва. CORS только для своего приложения. В проде без `JWT_SECRET` не запускается.

Ограничения: подтверждения email нет; регистрация показывает, что email занят (с лимитом по IP).

## Запуск
```bash
docker compose up --build            # http://localhost:8000/docs  (токен статистики: local-admin)
```
Без Docker (SQLite):
```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/alembic upgrade head && .venv/bin/uvicorn app.main:app --reload
```
Приложение с аккаунтом: `NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev`.

## Проверки
```bash
.venv/bin/pytest -q && .venv/bin/ruff check .
TEST_DATABASE_URL=postgresql://focusai:focusai@localhost:5432/focusai .venv/bin/pytest -q   # на Postgres
```

## Деплой (Vercel + Neon)
Переменные: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_TOKEN`, `ALLOWED_ORIGINS`. Миграции: `alembic upgrade head` с боевым `DATABASE_URL`.
Затем у приложения задать `NEXT_PUBLIC_API_URL` и передеплоить.

Боевой сервер: https://focusai-api.vercel.app/docs · статистика: https://focusai-api.vercel.app/admin
Не добавляйте `pyproject.toml` без списка зависимостей: Vercel тогда не читает `requirements.txt`.
