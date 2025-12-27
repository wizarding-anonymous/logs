# 4. API (REST, OpenAPI‑style в тексте)

## 4.1 Общие правила
- Base URL: `http://localhost:3000/api`
- Auth: JWT в `Authorization: Bearer <token>` **или** cookie `access_token` (httpOnly).
- Формат: JSON (`Content-Type: application/json`) кроме upload.
- Идемпотентность: заголовок `Idempotency-Key` для mutating запросов (POST/PATCH).  
  Повтор с тем же ключом и тем же телом вернет сохраненный ответ; если тело отличается → `409 Idempotency conflict`.
- Пагинация: `limit` (1..100), `offset` (>=0) где применимо.
- Типовые коды ошибок:
  - `400` — неверные параметры/переход стадии
  - `401` — не авторизован
  - `403` — запрещено (RBAC/ABAC)
  - `404` — сущность не найдена / документ недоступен по visibility
  - `409` — конфликт идемпотентности
  - `422` — валидация DTO (ValidationPipe)

## 4.2 Auth
### POST `/auth/signup` (dev)
Body:
```json
{ "email": "user@example.com", "password": "secret123" }
```
Response: `{ "ok": true }` + cookie `access_token`.

### POST `/auth/login`
Body аналогично.

### POST `/auth/logout`
Очищает cookie.

### GET `/auth/me`
Response:
```json
{
  "user": { "id": "uuid", "email": "…", "locale": "ru", "roles": ["importer_buyer"] },
  "memberships": [ { "org": { "id": "uuid", "name_ru": "…" }, "role": "importer_admin" } ]
}
```

## 4.3 Organizations
### POST `/orgs/self` (onboarding)
Создает организацию с `kyb_status=pending` и добавляет текущего пользователя как `org_members.role`.

Body:
```json
{
  "name_ru": "ООО Ромашка",
  "name_cn": "罗马什卡",
  "inn": "…",
  "ogrn": "…",
  "address_ru": "…",
  "address_cn": "…",
  "requisites": { "bank": "...", "account": "..." },
  "member_role": "importer_admin"
}
```

Response:
```json
{ "org": { "id": "uuid", "name_ru": "…" }, "membership": { "org": { "id": "uuid" }, "role": "importer_admin" } }
```

### GET `/orgs`
Backoffice видит все org; остальные — только свои (по membership).

### GET `/orgs/:id`
Только backoffice или член организации.

### PATCH `/orgs/:id` (backoffice)
Обновляет данные организации.

### Members
- GET `/orgs/:id/members`
- POST `/orgs/:id/members` body `{ "user_id": "uuid", "role": "importer_buyer" }`

### Units
- GET `/orgs/:id/units`
- POST `/orgs/:id/units` body `{ "name_ru": "...", "name_cn": "...", "address_ru": "...", "address_cn": "..." }`

## 4.4 Deals
### GET `/deals?limit=50&offset=0&text=...`
Возвращает сделки пользователя (по организациям) или все сделки для backoffice.

### POST `/deals`
Body:
```json
{
  "org_id": "importer_org_id",
  "supplier_org_id": "uuid (optional)",
  "title": "Название (RU)",
  "incoterm": "FOB",
  "hs_code": "…",
  "goods_desc": { "ru": "…", "cn": "…" },
  "budget": 12345,
  "items": [
    { "name_ru": "…", "name_cn": "…", "hs_code": "…", "qty": 10, "unit": "pcs" }
  ]
}
```
Response: Deal + `stages[]`, `participants[]`, `items[]`.

### GET `/deals/:id`
Deal detail.

### POST `/deals/:id/advance`
Body: `{ "next_stage": "Contracted" }`  
Переход только на следующий этап по порядку; иначе `400 Invalid stage transition`.

### Participants
- GET `/deals/:id/participants`
- POST `/deals/:id/participants` body `{ "org_id": "uuid", "role": "logistics" }`

## 4.5 RFQ / Quotes
- GET `/deals/:dealId/quotes`
- POST `/deals/:dealId/quotes` (supplier_manager)
  ```json
  { "total_price": 1000, "currency": "USD", "incoterm": "FOB", "lead_time_days": 30, "note": "..." }
  ```
- POST `/deals/:dealId/quotes/:quoteId/select` (importer_admin)

## 4.6 Payments (учет)
- GET `/deals/:dealId/payments`
- POST `/deals/:dealId/payments`
  ```json
  { "title": "Аванс 30%", "amount": 1000, "currency": "USD", "due_at": "2026-01-01T00:00:00Z" }
  ```
- PATCH `/deals/:dealId/payments/:paymentId/confirm`

## 4.7 Documents
### GET `/deals/:dealId/documents`
С учетом visibility.

### POST `/deals/:dealId/documents` (multipart/form-data)
Fields:
- `file` (binary)
- `type` (string, напр. `contract`)
- `visibility` (all/importer/supplier/logistics/customs/qc/cert)
- `locale` (ru/cn/en)
- `version_of` (uuid, optional)

### GET `/deals/:dealId/documents/:docId/download`
Response: `{ "url": "https://…", "filename": "…", "mime": "…" }`

### Comments
- GET `/deals/:dealId/documents/:docId/comments`
- POST `/deals/:dealId/documents/:docId/comments` body `{ "body": "..." }`

## 4.8 Dossier / Templates
- GET `/document-templates`
- POST `/document-templates` (backoffice)
- GET `/deals/:dealId/dossier` — сверяет `document_templates.code` с `deal_documents.type`.

## 4.9 Messages (чат)
- GET `/deals/:dealId/messages`
- POST `/deals/:dealId/messages` body `{ "body": "...", "lang": "ru" }`

## 4.10 Logistics
- GET `/deals/:dealId/shipments`
- POST `/deals/:dealId/shipments` body `{ "mode":"sea", "carrier":"...", "booking_ref":"...", "eta":"2026-01-01T00:00:00Z" }`
- POST `/deals/:dealId/shipments/:shipmentId/events` body `{ "status":"InTransit", "location":"...", "note":"..." }`

## 4.11 Customs / Certification
- GET `/deals/:dealId/customs`
- PATCH `/deals/:dealId/customs/items/:itemId` body `{ "status":"done", "comment":"..." }`
- GET `/deals/:dealId/certification`
- PATCH `/deals/:dealId/certification/items/:itemId` body `{ "status":"done", "comment":"..." }`

## 4.12 QC Inspection
- GET `/deals/:dealId/inspection`
- PATCH `/deals/:dealId/inspection/complete` body `{ "report_doc_id":"uuid", "summary":"..." }`

## 4.13 Notifications
- GET `/notifications`
- PATCH `/notifications/:id/read`

## 4.14 Backoffice (admin)
- GET `/admin/orgs`
- PATCH `/admin/orgs/:orgId/kyb` body `{ "kyb_status":"approved", "note":"..." }`
- GET `/admin/deals`
- GET `/admin/audit?deal_id=...&actor_user_id=...`

## 4.15 PDF (stub)
- POST `/deals/:dealId/pdf/summary` — ставит job в очередь `pdf.jobs`, worker генерирует событие `PdfGenerated` (без PDF в MVP).

