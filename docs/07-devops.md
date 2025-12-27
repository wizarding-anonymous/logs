# 7. Стек и инфраструктура (DevOps)

## 7.1 Обоснование технологий (MVP)
- **Next.js**: быстрый UI, SSR/SSG, удобный B2B кабинет.
- **NestJS**: модульность (modular monolith), guards/interceptors (RBAC/ABAC/idempotency).
- **PostgreSQL**: транзакционность, JSONB для двуязычных/гибких полей.
- **RabbitMQ**: topic‑events, retry/DLQ, decoupling модулей.
- **MinIO (S3)**: документы, версии, presigned URL.
- **OpenSearch**: полнотекстовый поиск по сделкам (worker‑индексация).
- **Keycloak**: OIDC/MFA/SSO (в MVP поднят инфраструктурно; интеграция — Release 2).
- **Kubernetes**: единый путь к stage/prod.

## 7.2 Local dev: Docker Compose
Файл: `infra/docker-compose.yml`

Сервисы:
- `postgres`, `redis` (зарезервировано под кэш/rate limit), `rabbitmq`, `minio` + `minio-init`, `opensearch`, `keycloak`, `mailhog`
- `backend` (API) + `worker` (фоновые задачи) + `frontend`

Bootstrap (dev):
- при старте `backend/worker` выполняют `node dist/scripts/migrate.js`:
  - применяет миграции
  - создает backoffice пользователя из env `BOOTSTRAP_BACKOFFICE_EMAIL/PASSWORD` (если задано)
  - seed‑ит базовые `document_templates` (idempotent)

## 7.3 Kubernetes (stage/prod)
Файлы: `infra/k8s/*.yml`
- `api-deployment.yml` — Deployment+Service для API
- `worker-deployment.yml` — Deployment для worker
- `frontend-deployment.yml` — Deployment+Service для UI
- `migrate-job.yml` — Job для миграций/seed (запускать перед rollout)
- `ingress.yml` — Ingress
- `secret-example.yml` — пример Secret (не хранит реальные секреты)

Рекомендация:
- Postgres/S3/OpenSearch/Rabbit/Keycloak — как managed services (или отдельные чарты), а манифесты приложения держать тонкими.

## 7.4 CI/CD outline (рекомендуемый)
Pipeline (GitHub Actions/GitLab CI):
1) `lint` + `test`:
   - `cd backend && npm ci && npm test && npm run build`
   - `cd frontend && npm ci && npm run build`
2) Security checks:
   - dependency audit, SAST (без автопочинки в CI)
3) Docker build & push:
   - `backend` image
   - `frontend` image
4) Deploy:
   - apply secrets/config
   - run migrations job (k8s Job) перед rollout
   - rollout deployments
