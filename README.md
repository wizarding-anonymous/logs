# ВЭД‑под ключ (MVP)

B2B multi‑tenant веб‑платформа для сопровождения ВЭД‑сделок Россия ↔ Китай: RFQ → контракт → учет оплат → производство/QC → экспорт → перевозка → импорт/таможня → доставка → закрытие сделки. Вся функциональность привязана к **сделке** и её **этапам**, с аудитом и событиями.

## Репозиторий
- `backend/` — NestJS API (modular monolith) + TypeORM/PostgreSQL, S3 (MinIO), RabbitMQ event bus, OpenSearch, worker.
- `frontend/` — Next.js UI (RU; хранение RU/CN данных поддержано на уровне модели).
- `infra/` — `docker-compose.yml` для local dev + минимальные K8s манифесты.
- `docs/` — продуктовая и техническая спецификация (workflow, ERD, API, события, безопасность, DevOps).

## Быстрый старт (local dev через Docker)
1) Запуск:
   - `cd infra`
   - `docker compose up -d --build`

2) Открыть:
   - UI: `http://localhost:3001`
   - API: `http://localhost:3000/api`
   - Mailhog: `http://localhost:8025`
   - RabbitMQ UI: `http://localhost:15672` (guest/guest)
   - MinIO console: `http://localhost:9001` (dev/devdevdev)
   - OpenSearch: `http://localhost:9200`
   - Keycloak: `http://localhost:8080` (admin/admin)

3) Dev‑пользователи:
   - Backoffice (создаётся автоматически миграционным скриптом): `backoffice@ved.local` / `backoffice123`
   - Любой пользователь может зайти на `/login`, создать dev‑аккаунт и создать организацию в `/orgs`.

## Минимальный сценарий MVP
1) `/login` → создать аккаунт (dev) или войти.
2) `/orgs` → создать организацию и сделать её активной.
3) `/deals` → создать сделку (потребуется активная организация).
4) `/deals/{id}/documents` → загрузить документы (в MinIO), скачать по presigned URL, комментировать.
5) `/deals/{id}` → переводить этапы (importer_admin/backoffice), добавлять участников.
6) `/deals/{id}/chat` → чат по сделке (перевод RU↔CN — stub).
7) `/notifications` → получать события и SLA/overdue‑уведомления (worker).

## Документация
См. `docs/01-product-blueprint.md` и далее по нумерации.
