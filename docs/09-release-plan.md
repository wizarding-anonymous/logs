# 9. План релизов

## 9.1 MVP (6–10 недель)
**Цель:** закрыть end-to-end “сделка” с документами, статусами, исполнителями, аудитом и уведомлениями.

Критерии готовности:
- Multi-tenant доступ по org+deal, backoffice доступ
- Сделка создается, имеет таймлайн этапов, переходы валидируются
- Документы: upload/versioning/visibility/comments/download
- RFQ/Quotes: submit/select
- Logistics: shipment + events
- Customs/Certification/QC: чек-листы/инспекция
- Уведомления: inbox + email stub, SLA overdue
- DevOps: docker-compose, k8s manifests, понятный runbook

## 9.2 Release 2
- Перевод auth на Keycloak OIDC (включая MFA при необходимости)
- Temporal workflows (таймеры, ретраи, исключения, SLA escalation)
- Интеграции как адаптеры (перевозчики/таможня/перевод/скрининг) через события
- WORM/immutability: S3 Object Lock и/или внешнее хранилище аудита

## 9.3 Release 3
- Аналитика и отчеты (SLA, исполнители, конверсия, финансовые отчеты)
- Расширение справочников (HS/ТН ВЭД, инкотермс, порты/маршруты)
- Расширение модуля финучета и безопасные механики эскроу (только легальные провайдеры)

