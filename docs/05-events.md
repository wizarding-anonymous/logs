# 5. Event Model (RabbitMQ)

## 5.1 Базовая схема события
События публикуются через `EventBus` и имеют общий envelope:
```json
{
  "event_id": "uuid",
  "ts": "2025-12-14T12:00:00.000Z",
  "type": "DealCreated",
  "actor": { "user_id": "uuid", "org_id": "uuid" },
  "deal_id": "uuid",
  "payload": { }
}
```

JSON Schema (упрощенно):
```json
{
  "type": "object",
  "required": ["event_id", "ts", "type", "payload"],
  "properties": {
    "event_id": { "type": "string", "format": "uuid" },
    "ts": { "type": "string", "format": "date-time" },
    "type": { "type": "string" },
    "actor": {
      "type": "object",
      "properties": {
        "user_id": { "type": "string", "format": "uuid" },
        "org_id": { "type": "string", "format": "uuid" }
      }
    },
    "deal_id": { "type": "string", "format": "uuid" },
    "payload": { "type": "object" }
  }
}
```

## 5.2 Exchanges (topic)
Создаются в `backend/src/modules/queue/rabbit.provider.ts`.
- Domain events:
  - `deal.events`
  - `doc.events`
  - `message.events`
  - `shipment.events`
  - `customs.events`
  - `cert.events`
  - `qc.events`
  - `payment.events`
  - `rfq.events`
  - `admin.events`
- Jobs:
  - `search.jobs`
  - `doc.jobs`
  - `pdf.jobs`
- `notification` (зарезервировано)

## 5.3 Retry/DLQ стратегия (worker)
Worker использует:
- `<queue>.retry` — TTL очередь (отложенный повтор)
- `<queue>.dlq` — dead-letter очередь
- `x-attempts` header — счетчик попыток (max 5)

## 5.4 Exactly-once (на уровне consumer)
Таблица `event_consumption` фиксирует обработку `(consumer, event_id)`:
- при обработке worker делает `INSERT ... ON CONFLICT DO NOTHING`
- если запись уже есть → сообщение ack без повторной обработки

## 5.5 Ключевые доменные события (MVP)
### Deals (`deal.events`)
- `DealCreated` payload `{ deal_id }`
- `DealStageChanged` payload `{ from, to }`
- `DealParticipantAdded` payload `{ org_id, role }`

### RFQ (`rfq.events`)
- `QuoteReceived` payload `{ quote_id, supplier_org_id, total_price, currency, incoterm }`
- `SupplierSelected` payload `{ quote_id, supplier_org_id }`

### Documents (`doc.events` + `doc.jobs`)
- `DocumentUploaded` payload `{ doc_id, type, version, version_of, visibility }`
- `DocumentCommented` payload `{ document_id, comment_id }`
- Job: `DocumentScanRequested` payload `{ doc_id }` → worker ставит `scan_status=clean` (stub)

### Messages (`message.events`)
- `MessagePosted` payload `{ message_id, lang }` (перевод RU↔CN — stub)

### Logistics (`shipment.events`)
- `ShipmentBooked` payload `{ shipment_id, mode, carrier, eta }`
- `ShipmentStatusUpdated` payload `{ shipment_id, status, location }`

### Customs (`customs.events`)
- `CustomsChecklistCreated` payload `{ checklist_id }`
- `CustomsChecklistUpdated` payload `{ item_id, status, comment }`

### Certification (`cert.events`)
- `CertificationChecklistCreated` payload `{ checklist_id }`
- `CertificationChecklistUpdated` payload `{ item_id, status, comment }`

### QC (`qc.events`)
- `InspectionCompleted` payload `{ inspection_id, report_doc_id }`

### Payments (`payment.events`)
- `PaymentPlanned` payload `{ payment_id, amount, currency, due_at }`
- `PaymentConfirmed` payload `{ payment_id }`

### Admin (`admin.events`)
- `OrgKybStatusChanged` payload `{ org_id, kyb_status, note }`

### Search (`search.jobs`)
- Job: `DealIndexRequested` payload `{ deal_id }` → worker индексирует в OpenSearch

### PDF (`pdf.jobs`)
- Job: `PdfGenerateRequested` payload `{ kind:"deal_summary" }` → worker генерирует `PdfGenerated` (stub уведомление)

## 5.6 Уведомления (inbox/email)
Worker конвертирует доменные события (с `deal_id`) в `notifications` для всех пользователей организаций‑участников сделки, кроме `actor.user_id`.

