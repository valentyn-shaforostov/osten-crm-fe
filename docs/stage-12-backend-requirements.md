# Stage 12 · Backend Requirements

## Перевірений контракт

OpenAPI згенеровано із локального FastAPI через `create_app().openapi()`. Переходи, побічні ефекти та обмеження доступу також звірено з реалізацією сервісів.

| Сценарій | Чинний контракт під `/api/v1` |
| --- | --- |
| Воронка | `GET /lead-stages` повертає масив `LeadStageRead`, упорядкований за `sort_order, id`. Неактивні етапи зберігаються в історичних записах. |
| Список звернень | `GET /leads` → `LeadListResponse` із `items`, `total`, `page`, `page_size`. Підтримує `stage_id`, `status`, пошук, відповідального або непризначені, джерело, період, поточні додаткові фільтри й сортування. |
| Звернення й історія | `GET /leads/{id}`, `GET /leads/{id}/history`. Читання потребує `leads.view`. |
| Зміна етапу | `PATCH /leads/{id}/stage` із `{ stage_id }`, дозвіл `leads.change_stage`. Запис має бути активним, цільовий етап доступним. Backend визначає етапи, що потребують конвертації, і повертає `409 LEAD_CONVERSION_REQUIRED` або `LEAD_CONVERSION_INCOMPLETE` для відповідного стану. |
| Статус і відмова | `PATCH /leads/{id}/status` із `status`, `rejection_reason_id`, `rejection_comment`, дозвіл `leads.change_status`. Для відмови потрібна причина з `GET /lead-rejection-reasons` або непорожній коментар. |
| Конвертація | `GET /leads/{id}/conversion`, `GET /leads/{id}/conversion/client-matches`, `POST /leads/{id}/conversion`. Майстер передає вибір клієнта й дані проєкту. Backend потребує `leads.view`, `leads.change_stage`, `leads.convert`, переводить запис на `documents_received` і зберігає поточний `status`. |
| Призначення звернення | Наявний `PATCH /leads/{id}/responsible` із `responsible_user_id`, дозвіл `leads.assign`. |
| Список завдань | `GET /tasks` → `TaskListRead` із `items`, `total`, `page`, `page_size`. Підтримує `status`, пошук, виконавця, постановника, проєкт, пріоритет, діапазони дат і поточні фільтри. `TaskRead` містить проєкт і виконавця в межах доступу, `due_at`, `is_overdue` та підсумок чек-листа. |
| Завдання й історія | `GET /tasks/{id}`, `GET /tasks/{id}/history`. Діють `tasks.view` / `tasks.view_all` та перевірка доступу до запису. |
| Зміна статусу | `PATCH /tasks/{id}/status` із `{ status }` → `TaskDetailRead`. Потрібен `tasks.change_status`, доступ до запису і зв’язок із завданням як виконавця чи постановника або дозвіл `tasks.assign`. Завершення з активним таймером повертає 409. Скасування приймає сам статус. |
| Призначення завдання | Наявні `PATCH /tasks/{id}/assignee`, `PATCH /tasks/{id}/assigner` і підтримка призначення через чинний `TaskUpdate` з перевіркою `tasks.assign`. |
| RBAC | `GET /auth/me` повертає актуальні коди дозволів. Чинний Axios-клієнт додає CSRF-токен до змін. |

Дозволені переходи завдань згідно з `STATUS_TRANSITIONS`:

- `new` → `in_progress`, `waiting`, `completed`, `canceled`
- `in_progress` → `waiting`, `completed`, `canceled`
- `waiting` → `in_progress`, `completed`, `canceled`
- `completed`, `canceled` → `new`, `in_progress`

## Потрібні контракти для розширення

- **Групи етапів звернень.** `LeadStageRead` містить `id`, `code`, `name`, `sort_order`, `is_active` і часові мітки. Для авторитетного групування всіх етапів потрібна ознака групи етапу з кодом і порядком. `rejected` і `client` сьогодні є окремими значеннями `LeadStatus`, які співіснують з будь-яким етапом. Дошка показує повний каталог етапів, статус на картці та фільтр за статусом. Відмова доступна на сторінці звернення.
- **Одночасна зміна етапу і статусу.** Для перетягування у майбутню колонку, яка одночасно задає кінцевий етап і статус відмови, потрібна одна транзакційна команда з `stage_id`, `status`, `rejection_reason_id` або `rejection_comment` та перевіркою обох дозволів. Поточні PATCH-операції змінюють ці поля незалежно.
- **Порядок карток.** Для ручного упорядкування потрібні збережене поле позиції й контракт зміни позиції. Поточне сортування виконує сервер за вибраним полем та стабільним ідентифікатором. Перенесення між колонками використовує наявні PATCH-операції.

Фільтрація і пагінація за колонкою та точний `total` доступні через чинні списки.
