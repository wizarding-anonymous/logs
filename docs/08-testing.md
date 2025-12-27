# 8. Тестирование (стратегия)

## 8.1 Пирамида тестов
1) **Unit** (Jest): доменная логика (переходы этапов, валидации, политики).
2) **Integration**: контроллеры + DB (Postgres) + mock внешних сервисов (S3/Rabbit/OpenSearch).
3) **E2E** (Playwright/Cypress): критические сценарии UI.

## 8.2 Что покрывать в MVP (минимум)
### Unit (backend)
- Deal stage transitions: допустимые/недопустимые переходы
- Visibility документов: выдача/скрытие по роли участника
- Idempotency: повторный запрос возвращает тот же ответ, конфликт при разном payload

### Integration (backend)
- Auth: signup/login/me/logout (cookie + bearer)
- Orgs: `/orgs/self` создает org+membership и виден в `/auth/me`
- Deal: создание сделки создает `deal_stages` и `deal_participants`
- Docs: upload → запись в БД, download → presigned url (MinIO в compose)

### E2E (frontend)
- Login → create org → create deal
- Upload document → comment → download
- Advance stage → появление уведомления

## 8.3 Текущее состояние
- Есть unit тест `backend/src/modules/deal/deal.service.spec.ts` (проверка недопустимого перехода стадии).

