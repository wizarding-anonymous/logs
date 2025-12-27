# 2. Архитектура (MVP)

## 2.1 Выбранный подход
**Modular monolith** (NestJS) + **event bus** (RabbitMQ) + отдельный **worker**‑процесс для фоновых задач.

Почему так:
- Быстрое развитие доменной модели без overhead микросервисов.
- Внутренние доменные события обеспечивают слабую связность модулей и готовность к декомпозиции.
- Фоновые задачи (уведомления/SLA/индексация/PDF/scan) вынесены в worker (масштабирование отдельно).

## 2.2 Стек (MVP)
- Frontend: Next.js + TypeScript
- Backend: NestJS + TypeScript, TypeORM
- DB: PostgreSQL
- Object storage: MinIO (S3 API)
- Event bus: RabbitMQ (topic exchanges)
- Search: OpenSearch (индексация сделок через job очередь)
- IAM: Keycloak поднят в infra; в dev используется локальная auth (JWT cookie)
- Infra: Docker Compose (dev), Kubernetes manifests (stage/prod)

## 2.3 Логическая схема компонентов
```mermaid
flowchart LR
  UI[Frontend: Next.js] -->|HTTP /api| API[Backend: NestJS]
  API --> PG[(PostgreSQL)]
  API --> S3[(MinIO / S3)]
  API --> OS[(OpenSearch)]
  API --> MQ[(RabbitMQ exchanges)]
  API --> KC[(Keycloak OIDC - stage/prod)]

  MQ --> W[Worker: notifications/SLA/search/PDF/doc-scan]
  W --> PG
  W --> OS
  W --> SMTP[(SMTP: Mailhog/dev)]
```

## 2.4 C4: Context
```mermaid
flowchart TB
  subgraph Users[Пользователи]
    Imp[Импортер (РФ)]
    Sup[Поставщик (КНР)]
    Log[Логист/экспедитор]
    Cus[Таможенный представитель]
    QC[Инспектор QC]
    Cert[Сертификация/маркировка]
    BO[Backoffice платформы]
  end

  Imp --> UI
  Sup --> UI
  Log --> UI
  Cus --> UI
  QC --> UI
  Cert --> UI
  BO --> UI

  UI[Web UI] --> API[Platform API]

  API --> Ext[Внешние системы (в MVP stubs)]
  Ext --> Carriers[Перевозчики]
  Ext --> CustomsSys[Таможня/ЭДО]
  Ext --> Screening[KYB/KYC screening]
```

## 2.5 C4: Container
```mermaid
flowchart TB
  UI[Next.js Frontend] -->|REST /api| API[NestJS API]
  API --> PG[(PostgreSQL)]
  API --> S3[(MinIO/S3)]
  API --> OS[(OpenSearch)]
  API --> MQ[(RabbitMQ)]
  API --> KC[(Keycloak)]
  MQ --> Worker[Worker process]
  Worker --> PG
  Worker --> OS
  Worker --> SMTP[(SMTP)]
```

## 2.6 Модули backend (modular monolith)
- `auth`: login/signup (dev), `GET /auth/me`
- `org`: организации, членства, подразделения (`/orgs`, `/orgs/self`)
- `deal`: сделки, участники, этапы/SLA (`/deals`)
- `rfq`: предложения (quotes) (`/deals/:dealId/quotes`)
- `payment`: платежные вехи (`/deals/:dealId/payments`)
- `document`: документы/версии/visibility/comments (`/deals/:dealId/documents`)
- `dossier`: шаблоны документов и досье (`/document-templates`, `/deals/:dealId/dossier`)
- `message`: чат по сделке (`/deals/:dealId/messages`)
- `logistics`: перевозки/события (`/deals/:dealId/shipments`)
- `customs`: чек-лист таможни (`/deals/:dealId/customs`)
- `certification`: чек-лист сертификации (`/deals/:dealId/certification`)
- `qc`: инспекция (`/deals/:dealId/inspection`)
- `notification`: inbox уведомления (`/notifications`)
- `backoffice`: KYB, обзор сделок/аудита (`/admin/*`)
- `queue/search/pdf`: внутренние сервисы для event bus, jobs, индексации/генерации
- `audit/idempotency`: неизменяемый audit log + идемпотентность API

## 2.7 Стратегия роста (после MVP)
1) Выделять worker‑функции в отдельные сервисы (notifications, search-index, docs-scan, pdf).
2) Выделять bounded contexts по мере необходимости:
   - `docs-service` (документы/шаблоны/пакеты)
   - `workflow-service` (Temporal)
   - `integrations-service` (адаптеры провайдеров)
3) Перевод auth на Keycloak OIDC (MFA, SSO, централизованное управление пользователями).

