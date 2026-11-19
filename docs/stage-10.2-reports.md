# OSTEN — Stage 10.2: Звіти та аналітика

Реалізовано frontend-модуль `/reports` у чинному AppLayout. Backend, авторизація, Axios instance і QueryClient залишаються існуючими. Нових залежностей немає. Логотип і компоненти OSTEN використовуються через чинний layout.

## Сторінки та компоненти

- `ReportsPage`: навігація шістьма напрямами, перевірка permissions, період, URL-фільтри, оновлення та внутрішній експорт.
- `TimeReportPage`: summary, графік за днями, розподіли за співробітниками та проєктами, загальна таблиця TimeEntry.
- `AggregateReportPage`: повні спискові екрани співробітників, проєктів, подій, потенційних клієнтів і фінансів. Спільна оболонка прибирає дублювання таблиць та обробки станів.
- `ReportDetailPage`: деталі співробітника або проєкту з прямим URL, статистикою, графіком і розподілами; перехід до спільного TimeEntry Report.
- `ReportDateRange`: Сьогодні, Цей тиждень, Цей місяць, Минулий місяць, Довільний період.
- `ReportFilters`: пошук і вибір доступних співробітників, проєктів, клієнтів; застосовні статуси, джерела, стадії, типи подій, оплачуваність проєкту.
- `ReportTable`, `ReportState`, `ReportEmptyState`, `ReportSummary`: спільні таблиці, backend-пагінація/сортування, skeleton, безпечні помилки та порожні стани.
- `ReportChart`: SVG-графік часу з датами по X та годинами по Y; понад 31 точку — лінія. Категорії — компактні CSS-діаграми за підходом Dashboard. У Dashboard немає окремої chart-бібліотеки; нову не встановлено.
- `ReportIndicators`: поточний статус проєкту та індикатор виконання плану. Відсоток понад 100% зберігається в тексті; обмежується лише ширина progress.
- `ReportExportMenu`: доступні з клавіатури Excel/PDF, захист від повторного запиту, скасування при закритті екрана, повідомлення через існуючий Notice.
- `ClientReportDialog`: фіксований проєкт, окремий період, checkbox ПІБ (початково false), preview та Excel/PDF. Є focus trap, Escape і повернення фокуса. Escape спочатку закриває розкриті варіанти експорту.

Маршрути: `/reports`, `/reports/:reportType`, `/reports/:reportType/:reportId`. Деталі підтримуються для `employees` і `projects`. Інші сутності відкриваються у чинних картках CRM за наявності source permission.

## Фактичний контракт backend

OpenAPI прочитано з `http://localhost:8000/openapi.json` 17.11.2026. Знімок Reports paths і транзитивних response schemas збережено в `stage-10.1-reports-openapi.json`. `api/contract.json` містить витяг query-параметрів, який використовується для whitelist на кожному endpoint. Тест звіряє витяг зі знімком та перевіряє fixtures за response schemas.

Усі наведені нижче endpoints — GET під `/api/v1/reports`:

| Endpoint | Використання |
| --- | --- |
| `/time` | Сводні показники, by_day, by_employee, by_project |
| `/time/entries` | Пагіновані TimeEntry та точні totals |
| `/employees` | План/факт і статистика завдань |
| `/employees/{user_id}` | Деталі співробітника |
| `/projects` | Агрегати проєктів |
| `/projects/{project_id}` | Деталі проєкту |
| `/events` | Summary, by_type, події та переноси |
| `/leads` | Когортна конверсія, чотири розподіли, таблиця |
| `/finances` | Рахунки та summary_by_currency |
| `/{time,employees,projects,events,leads,finances}/export` | Внутрішні Excel/PDF (шість окремих endpoints) |
| `/projects/{project_id}/client-report` | Client-safe JSON preview |
| `/projects/{project_id}/client-report/export` | Клієнтські Excel/PDF |

Для довідників повторно використано існуючі `/users`, `/projects`, `/clients` (search, page, page_size=20), `/event-types` і `/lead-stages`. Пошукові запити мають debounce 300 мс; результати не завантажуються всіма сторінками. Фільтри джерел показуються лише за відповідними наявними permissions.

## Фільтри, URL і запити

Єдиним станом активних фільтрів є query string через `useSearchParams`. У запит передаються лише підтримувані endpoint поля. Зміна параметрів створює новий Query key, скидає page до 1 та оновлює експорт. Back/Forward відновлює попередню вибірку. Перехід між вкладками переносить лише дати; специфічні фільтри скидаються.

Початково використовується поточний календарний місяць Kyiv. Поточна дата визначається чинною utility `todayKey` з Europe/Kyiv, календарні межі — календарною арифметикою UTC над цією датою. Фіксовані UTC offsets не застосовуються. API отримує YYYY-MM-DD, обидві межі включно. Валідація блокує неможливі/порожні дати, зворотний діапазон і понад 366 днів. Порожні введені дати не замінюються автоматично датами місяця.

Ключі мають вигляд `["reports", userAndPermissionsScope, endpoint, supportedFilters]`. Застосовується існуючий QueryClient. Завантажується активний звіт; для часу — summary і одна сторінка entries. Polling відсутній. Axios отримує AbortSignal. Під час повторного запиту дані приховуються skeleton, щоб кеш не виглядав актуальною новою вибіркою.

## Дані, таблиці та точність

Пагінація серверна: початково 25 рядків, доступні 25/50/100, підтримується також дозволений backend розмір із URL. Показуються page, total і Next/Previous. Серверне сортування ввімкнене тільки для TimeEntry, Employees і Projects та тільки за полями їх OpenAPI enum. Події, ліди й фінанси не отримують вигадані sort-параметри.

TimeEntry включає дату, співробітника, клієнта, проєкт, завдання, активність, опис, початок, завершення та duration_hours. Nullable task/activity відображаються як «—». Натискання на завдання/активність застосовує відповідний фільтр; натискання на агрегат співробітника/проєкту деталізує ту саму таблицю. Час початку/завершення форматується в Europe/Kyiv; тривалість береться з backend.

Офіційні hours, totals, completion_percent і conversion_percent форматуються зі строкових decimal-полів backend. Суми рядків, різниця timestamps, частки та конверсія на frontend не обчислюються. Number використовується тільки для геометрії графіків/progress та пагінації. Грошові значення форматує існуючий `formatMoney`; різні валюти відображаються окремо. Null зберігає стан відсутності даних, а не стає нулем.

Для співробітників відокремлено завершені за період завдання від поточних завдань у роботі та прострочених. План використовує поточну ціль, що пояснено в UI. У подіях кількість унікальних events відокремлена від reschedule_operations. Конверсія лідів супроводжується поясненням когорти.

## Excel/PDF і клієнтський preview

Експорт використовує ті самі активні фільтри й сортування. `view=detailed` передається лише там, де дозволено OpenAPI. На detail-екранах додатково передається primary user_id/project_id. Backend документує повну відфільтровану вибірку незалежно від page; frontend не перебирає сторінки.

Існуючий Axios запитує Blob із чинною cookie-сесією. Перевіряються MIME і сигнатура PDF/ZIP, щоб JSON-помилка не збереглася як документ. JSON Blob errors декодуються через існуючий error normalizer; UI не показує технічні повідомлення backend. Ім’я береться з безпечного Content-Disposition, включно з RFC5987, або fallback. Тимчасовий Object URL звільняється після початку завантаження. Активний запит заблокований від дублювання і скасовується при зміні вибірки, виході з екрана чи втраті прав. Timeout не збільшувався; PDF/XLSX у браузері не генеруються.

ClientReportDialog запитує виключно client-report response. Preview показує organization.name, client.name, project.name, період, generated_at, client-safe роботи й totals. Внутрішні TimeEntry/Task/Activity IDs та внутрішні описи не копіюються в preview. Параметри preview і client export збігаються; після зміни періоду або checkbox попередній preview приховується.

## Dynamic RBAC і кеш

Sidebar та вкладки використовують чинний hasPermission і report permissions з узгодженого контракту. Для Leads додатково потрібен leads.view. Назви ролей не визначають доступ. `/reports` обирає першу дозволену вкладку; заборонений прямий URL переходить у чинний `/forbidden`.

Для view_own немає вибору іншого співробітника; чужий user_id із URL блокується перед запитом. Експорт приховано без reports.export_internal. Клієнтські документи, відповідно до опису фактичного API, допускають reports.export_client **або** reports.export_internal.

Scope ключів включає user ID і набір актуальних permissions. Guard у чинному QueryClient скасовує та видаляє report-related queries при зміні користувача або прав. clearAuthenticatedState очищає Reports також при logout/session expiry. Компоненти remount за scope, що закриває старий preview і скасовує export. При 403/404 дані помилкового звіту приховуються; для Time приховується весь екран, якщо будь-який із двох scoped endpoints відмовив у доступі. Остаточна авторизація залишається на backend.

## Відмінності API та межі перевірки

1. Максимальний період — 366 днів. Максимум XLSX — 5000 рядків, PDF — 1000 рядків, файл — 10 MiB; backend повертає 413 при перевищенні.
2. Activity є тією самою збереженою TimeEntry; activity_id — її ID. EntryRead.activity обов’язкова за поточним OpenAPI, хоча UI додатково безпечно обробляє null.
3. Агрегати часу не містять share_percent і counts для кожного проєкту: ці необов’язкові колонки не вигадані.
4. Events повертає project_id/responsible_user_id без імен; Leads — responsible_user_id; Invoices — client_id/project_id. Відображаються дозволені посилання на чинні картки або повідомлення про відсутню назву. Додаткових запитів на кожен рядок немає.
5. Lead source enum у Reports: landing, phone, referral, social, email, other. Чинний frontend Leads містить social_media; у Reports надсилається саме фактичний social з OpenAPI. Stage — catalog code; event_type — catalog UUID.
6. Історичні цілі співробітників backend не надає; використано поточні та відповідне пояснення. Nullable task/event метрики не замінюються нулями.
7. Поточний CurrencySummary визначає confirmed amounts як string; UI додатково обробляє null без фіктивних оплат.
8. OpenAPI не перераховує конкретні RBAC codes. Використано report codes узгодженого завдання; реєстр `/permissions` без сесії повертає 401. Їх відповідність live permission registry окремо не підтверджена.
9. Браузерний smoke виконано на ізольованих fixtures, що проходять перевірку фактичних response schemas. Авторизованої backend-сесії в тестовому Chromium немає: реальні дані, registry permissions, вміст сформованих backend PDF/XLSX та повний live end-to-end під різними користувачами не перевірені. Endpoints реального backend без сесії перевірено: відповідають 401. Fixtures не включені в production UI і не замінюють дані backend.

## Перевірки

Фінальна перевірка 17.11.2026:

| Команда | Результат |
| --- | --- |
| `npm run test` | 52 test files, 295 tests passed; 91 новий тест Reports і 204 наявні тести |
| `npm run lint` | exit 0, 0 errors; 7 наявних попереджень react-refresh у DashboardWidgetCard.jsx |
| `npm run build` | exit 0; production build успішний |
| `git diff --check` | Без помилок |

Vite попереджає про загальний JS chunk понад 500 kB (приблизно 1,11 MB / 307 kB gzip). Нових бібліотек або залежностей модуль не додає; поділ існуючого загального bundle не входив у цей етап.

Тести включають Sidebar/RBAC, дозволені вкладки, прямі URL, Back/Forward, period presets, timezone/DST, валідацію дат, whitelist параметрів, пошукові фільтри, серверну пагінацію/сортування, drill-down, backend totals, nullable relationships, plan/null/>100%, деталі, client-safe preview, валюти/null confirmations, помилки та retry, всі 12 внутрішніх export type/format комбінацій, обидва client формати, MIME/signature/filename/Blob cleanup, дублікати, скасування, зміну прав та logout cache cleanup.

Chromium smoke: усі шість вкладок завантажуються на 1440, 768 і 375 px; ширина документа дорівнює viewport, широкі таблиці прокручуються всередині контейнерів. Перевірено project details і client preview, ширину діалогу та відсутність внутрішніх IDs у ньому. Застосовано skill chrome-devtools-cli.

## Створені файли

```text
src/features/reports/__tests__/ReportsPage.test.jsx
src/features/reports/__tests__/fixtures.js
src/features/reports/__tests__/reportExport.test.jsx
src/features/reports/__tests__/reportUtils.test.js
src/features/reports/__tests__/reportsNavigation.test.jsx
src/features/reports/api/contract.json
src/features/reports/api/reports.api.js
src/features/reports/components/ClientReportDialog.jsx
src/features/reports/components/ReportChart.jsx
src/features/reports/components/ReportDateRange.jsx
src/features/reports/components/ReportExportMenu.jsx
src/features/reports/components/ReportFilters.jsx
src/features/reports/components/ReportIndicators.jsx
src/features/reports/components/ReportTable.jsx
src/features/reports/components/reportColumns.jsx
src/features/reports/hooks/useReports.js
src/features/reports/pages/AggregateReportPage.jsx
src/features/reports/pages/ReportDetailPage.jsx
src/features/reports/pages/ReportsPage.jsx
src/features/reports/pages/TimeReportPage.jsx
src/features/reports/utils/reportCache.js
src/features/reports/utils/reportFilters.js
src/features/reports/utils/reportFormatting.js
src/features/reports/utils/reportLabels.js
docs/stage-10.1-reports-openapi.json
docs/stage-10.2-reports.md
```

## Змінені файли

- `src/app/router.jsx` — маршрути Reports усередині чинного AppLayout.
- `src/components/layout/AppLayout.jsx` — один RBAC-aware пункт «Звіти».
- `src/app/query-client.js` — report cache guard на існуючому client.
- `src/features/auth/hooks/useAuth.js` — cancellation/cache cleanup при виході.
- `README.md` — посилання на документацію Stage 10.2.
