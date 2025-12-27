# 3. Доменная модель

## 3.1 Основные сущности (MVP)
- **User (`users`)**: `id`, `email`, `locale`, `roles[]` (platform roles, напр. `backoffice`), `status`.
- **Organization (`organizations`)**: `id`, `name_ru`, `name_cn`, `inn`, `ogrn`, `address_ru`, `address_cn`, `requisites(jsonb)`, `kyb_status`.
- **OrgMember (`org_members`)**: связь User↔Organization + `role` (RBAC в контексте организации).
- **Deal (`deals`)**: центральная сущность: `importer_org_id`, `supplier_org_id?`, `title_ru`, `title_cn?`, `hs_code?`, `incoterm?`, `goods_desc{ru,cn}`, `budget?`, `status`, `current_stage`.
- **DealStage (`deal_stages`)**: `code`, `status`, `started_at`, `completed_at`, `sla_due_at`, `last_sla_notified_at`.
- **DealParticipant (`deal_participants`)**: организация‑участник сделки + `role` (importer/supplier/logistics/customs/qc/cert).
- **DealDocument (`deal_documents`)**: документы сделки: `type`, `visibility`, `locale`, версионирование `version_of/version`, `storage_key`, `hash`, `scan_status`.
- **DealMessage (`deal_messages`)**: чат по сделке (RU/CN), `translations` (stub).
- **Shipment/ShipmentEvent (`shipments`, `shipment_events`)**: перевозка + события трекинга.
- **RFQ Quote (`rfq_quotes`)**: предложение поставщика.
- **PaymentMilestone (`payment_milestones`)**: учет оплат (planned/confirmed/overdue).
- **Customs/Certification checklists**: чек‑листы готовности.
- **Inspection (`inspections`)**: QC инспекция, привязка к отчету (`report_doc_id`).
- **Notification (`notifications`)**: inbox уведомления пользователю.
- **AuditLog (`audit_log`)**: append-only лог действий + `hash/prev_hash`.
- **IdempotencyKey (`idempotency_keys`)**: идемпотентность mutating API.
- **DocumentTemplate (`document_templates`)**: шаблоны документов для досье.
- **EventConsumption (`event_consumption`)**: dedup для consumer‑ов worker (exactly-once на уровне потребителя).

## 3.2 ERD (основные связи)
```mermaid
erDiagram
  users ||--o{ org_members : membership
  organizations ||--o{ org_members : has_members
  organizations ||--o{ org_units : has_units

  organizations ||--o{ deals : importer_org
  organizations ||--o{ deals : supplier_org

  deals ||--o{ deal_stages : stages
  deals ||--o{ deal_participants : participants
  deals ||--o{ deal_items : items
  deals ||--o{ deal_documents : documents
  deals ||--o{ deal_messages : messages
  deals ||--o{ shipments : shipments
  deals ||--o{ rfq_quotes : quotes
  deals ||--o{ payment_milestones : payments
  deals ||--o{ customs_checklists : customs
  deals ||--o{ certification_checklists : certification
  deals ||--o{ inspections : inspections

  shipments ||--o{ shipment_events : events

  deal_documents ||--o{ document_comments : comments
  users ||--o{ document_comments : authored
  users ||--o{ deal_messages : authored

  customs_checklists ||--o{ customs_items : items
  certification_checklists ||--o{ certification_items : items

  users ||--o{ notifications : inbox

  users {
    uuid id PK
    varchar email
    varchar locale
    text[] roles
  }
  organizations {
    uuid id PK
    varchar name_ru
    varchar name_cn
    varchar inn
    varchar ogrn
    text address_ru
    text address_cn
    jsonb requisites
    varchar kyb_status
  }
  deals {
    uuid id PK
    uuid importer_org_id FK
    uuid supplier_org_id FK
    varchar title_ru
    varchar title_cn
    varchar current_stage
    varchar status
    jsonb goods_desc
  }
  deal_documents {
    uuid id PK
    uuid deal_id FK
    varchar type
    uuid version_of
    int version
    varchar visibility
    varchar storage_key
    varchar hash
  }
```

## 3.3 Статусы и переходы сделки (state machine)
### Deal.status (в MVP используется частично)
- `draft` → `active` → `closed`
- (зарезервировано): `on_hold`, `cancelled`

### Deal.current_stage (фиксированный workflow)
```mermaid
stateDiagram-v2
  [*] --> RFQ
  RFQ --> SupplierSelected
  SupplierSelected --> Contracted
  Contracted --> PaymentPlan
  PaymentPlan --> Production
  Production --> ReadyForInspection
  ReadyForInspection --> InspectionDone
  InspectionDone --> ExportPrep
  ExportPrep --> Shipped
  Shipped --> InTransit
  InTransit --> ImportCustoms
  ImportCustoms --> Delivered
  Delivered --> Closed
  Closed --> [*]
```

## 3.4 Политики доступа (RBAC/ABAC)
### RBAC
- Источник ролей: `user.roles[]` (platform) + `org_members.role` (tenant‑scoped).
- `backoffice` имеет “god mode” (доступ ко всем org/deal).
- Ролевые ограничения задаются через `@Roles(...)` на endpoints.

### ABAC (доступ к сделке)
- Для всех endpoints вида `/deals/:dealId/*` пользователь должен быть участником сделки (`deal_participants`) через одну из своих организаций.
- Исключение: `backoffice`.

### Доступ к документам (visibility)
`deal_documents.visibility`:
- `all` — всем участникам сделки
- либо роль участника (`importer`, `supplier`, `logistics`, `customs`, `qc`, `cert`, `backoffice`)

Правило: пользователь видит документ, если он backoffice **или** его роль участника сделки совпадает с `visibility` (либо `all`).

