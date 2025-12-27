# 6. Безопасность и комплаенс

## 6.1 Threat model (коротко)
| Угроза | Риск | Контрмеры (MVP) | Дальше |
|---|---|---|---|
| Кража учетных данных | Захват аккаунта | JWT в httpOnly cookie, `helmet`, валидация DTO | Keycloak OIDC + MFA, device/session management |
| Broken access control | Утечка данных между организациями | RBAC (`org_members.role`) + ABAC (доступ к deal только участникам) | ABAC политики по атрибутам (ABAC rules engine) |
| Утечка документов | Коммерческие/персональные данные | visibility‑политика, presigned URL TTL 10 мин, hash файлов | SSE/KMS, Object Lock/WORM, DLP/AV скан |
| Replay/двойная запись | Дубликаты операций | `Idempotency-Key` interceptor | Distributed idempotency (Redis), outbox/inbox |
| Инъекции / XSS | Компрометация данных | ValidationPipe + whitelist, ORM, `helmet` | CSP, SAST/DAST, строгий output encoding |
| Brute force / DoS | Перебор пароля / деградация | базовая защита Nest/helmet | rate limiting (Redis), WAF, captcha |

## 6.2 Аудит‑лог и неизменяемость
Таблица `audit_log` содержит:
- `ts`, `actor_user_id`, `actor_org_id`, `deal_id`, `action`, `payload`
- `hash`, `prev_hash`

Логика:
- При каждом `append()` вычисляется `hash = SHA-256(JSON(entry + prev_hash))`.
- `prev_hash` берется как последний `hash`:
  - **по `deal_id`**, если он задан (цепочка на сделку)
  - **глобально**, если `deal_id` не задан

Ограничения MVP:
- DB не запрещает UPDATE/DELETE на уровне схемы.

Рекомендация для stage/prod:
- запрет UPDATE/DELETE триггерами или отдельным WORM‑хранилищем;
- экспорт аудита во внешнее неизменяемое хранилище.

## 6.3 Политика доступа к документам
Документ имеет `visibility`:
- `all` — всем участникам сделки
- `importer|supplier|logistics|customs|qc|cert|backoffice` — только соответствующим участникам

Контроль:
- ABAC: пользователь должен быть участником сделки (или backoffice)
- Дополнительно: фильтрация по `visibility` при листинге и при выдаче presigned URL.

## 6.4 KYB/KYC и “compliance-first”
В MVP:
- у организации есть `kyb_status: pending|approved|rejected`
- backoffice управляет статусом через `/admin/orgs/:orgId/kyb`
- сделки/документы/перевозки допускаются независимо от KYB статуса (для ускорения MVP)

Рекомендация:
- запрет на “боевые” этапы (например, `ExportPrep` и далее) до `kyb_status=approved`
- подключение провайдера KYB/KYC/санкционного скрининга через интеграционный модуль и события.

