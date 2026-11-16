# Stage 9.2 — внутрішні сповіщення

## Реалізація

Контракт звірено з OpenAPI запущеного backend (`http://localhost:8000/openapi.json`): `NotificationPage`, `NotificationRead`, `NotificationCount`, `EntityType`. Список містить `items`, `total`, `page`, `page_size`; сортування `created_at DESC, id DESC` забезпечує backend. Поля API не доповнюються штучними полями. CamelCase у presentation-компонентах — локальна модель відображення, API cache зберігає вихідні timestamps.

Один NotificationBell розміщений у наявному AppLayout Header, який тепер доступний також на desktop. NotificationPopover містить NotificationList, NotificationItem та NotificationEmptyState. Сторінки авторизації не використовують AppLayout.

Запити використовують наявний Axios client, HttpOnly cookies, CSRF interceptor та QueryClient:

- `GET /api/v1/notifications?page=1&page_size=20`
- `GET /api/v1/notifications/unread-count`
- `PATCH /api/v1/notifications/{notification_id}/read`
- `PATCH /api/v1/notifications/{notification_id}/unread`
- `POST /api/v1/notifications/read-all`

API adapter також передає наявні серверні параметри фільтрації, якщо їх надає caller; UI фільтрів не додавався.

Один HTTP polling unread-count кожні 30 секунд працює лише при змонтованому авторизованому Header. У фоновій вкладці polling призупинено. Фокус та відновлення мережі оновлюють дані. Автоматичних повторів після помилки немає. Червона точка без числа залежить від успішного count; помилка та початкове завантаження не створюють індикатор.

Список завантажується при відкритті, використовує page-based useInfiniteQuery, сторінку 20 записів та дедуплікацію за id. Після закриття зберігається перша сторінка; повторне відкриття актуалізує її. Закрита панель не опитує список.

Read/unread/read-all використовують mutation та invalidation списку й count після підтвердження backend. Optimistic updates не застосовані: rollback не потрібний. Захист від повторного натискання діє до завершення операції. Відкриття панелі не змінює статус. Клік на непрочитаний запис спочатку підтверджує read, потім переходить. Окреме вкладене status action не запускає навігацію.

Навігація використовує перевірені маршрути `/tasks/:taskId`, `/events/:eventId`, `/projects/:projectId`, `/leads/:leadId`, кодує id та зберігає існуючі guards. Зовнішні URL не використовуються. Frontend не фільтрує записи за ролями. При 403/404 очищає видимий список та актуалізує список/count; повідомлення про недоступні сутності не повторюють серверні конфіденційні деталі.

Cache keys містять user id. Logout/session expiry скасовує notification queries та видаляє їх cache. Зміна користувача перемонтовує Bell і закриває панель. Час відображається через Intl.DateTimeFormat з Europe/Kyiv, включно з DST.

Панель має адаптивну ширину, обмежену висоту, вертикальний scroll, ARIA dialog, keyboard focus trap, Escape, outside click та повернення focus. Unread має текст для screen reader, жирний заголовок і фонове виділення.

## Файли

Створено:

- `src/features/notifications/api/notifications.api.js`
- `src/features/notifications/hooks/useNotifications.js`
- `src/features/notifications/components/NotificationBell.jsx`
- `src/features/notifications/components/NotificationPopover.jsx`
- `src/features/notifications/components/NotificationList.jsx`
- `src/features/notifications/components/NotificationItem.jsx`
- `src/features/notifications/components/NotificationEmptyState.jsx`
- `src/features/notifications/utils/notificationUtils.js`
- `src/features/notifications/components/NotificationBell.test.jsx`
- `src/features/notifications/components/NotificationItem.test.jsx`
- `src/features/notifications/utils/notificationUtils.test.js`
- `docs/stage-9.2-notifications.md`

Змінено:

- `src/components/layout/AppLayout.jsx`
- `src/features/auth/hooks/useAuth.js`
- `src/api/client.js`
- `src/lib/api-data.js`

## Перевірки та обмеження

Повний regression suite: 48 файлів, 202 тести — усі проходять.

31 новий тест: Bell/count/error, відкриття/закриття, Escape/outside click/focus trap, empty/error/retry, item icons і fallback, довгі заголовки, read/unread/read-all, CSRF, помилки mutation, навігація, pagination/deduplication, polling/unmount/background/focus/reconnect, logout/cache isolation, backend-only records, Kyiv зимовий/літній час і обидва переходи DST, route mapping та відхилення зовнішніх цілей.

MSW моделює фактичні схеми backend. Тести frontend не доводять серверний RBAC: end-to-end перевірка з реальними обліковими записами різних ролей залишається окремою інтеграційною перевіркою. Доступ до OpenAPI перевірено, авторизовані live mutations не виконувалися.

Браузерний visual smoke test desktop/tablet/mobile не виконано: chrome-devtools CLI відсутній у середовищі. Responsive поведінка реалізована CSS, accessibility перевірена component tests.

Наявної toast-системи та Popover primitives у проєкті немає: використано компактну панель без нової UI-залежності; mutation errors виводяться через `role="alert"` усередині панелі.

Lint: 0 errors, 7 наявних warnings react-refresh у DashboardWidgetCard.jsx. Production build проходить; залишається попередження про bundle понад 500 kB.
