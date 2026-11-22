# Stage 11.2 — фінансовий frontend

## Статус

Реалізовано frontend UI та API integration layer. Stage 11.2 **не позначено завершеним**: авторизовані live integration tests та перевірка серверного RBAC різними обліковими записами залишаються необхідними.

Актуальний OpenAPI отримано з `http://localhost:8000/openapi.json`; усі 19 HTTP-операцій присутні. Попереднє повідомлення про недоступний backend більше не актуальне. Без cookie сесії `/auth/me`, Payments, Expenses, Categories та Analytics повертають 401. Справжні фінансові операції під час перевірки не створювалися.

## UI

Маршрути `/finances/overview`, `/finances/payments`, `/finances/expenses`, `/finances/debts`. Sidebar «Фінанси» відображається за актуальними permissions. Прямі URL перевіряють доступ; доступ лише до проєктних фінансів не відкриває загальний огляд.

- Огляд: серверні показники за кожною валютою, період Kyiv, Cash Flow по днях/місяцях, витрати за категоріями та таблиця кількості витрат.
- Надходження: реєстр, фільтри періоду/валюти/клієнта/проєкту/рахунку/статусу, серверна пагінація 25 та сортування.
- Витрати: єдина модель company/project, серверні scope та project_id, категорії, статуси, валюта, пагінація та сортування. Витрати за категоріями мають окремий явно видимий період.
- Заборгованість: поточний залишок незалежно від періоду потокових показників, фільтри, серверна пагінація/сортування, legacy state та історичний статус.
- Форми створення/редагування/деталей/скасування Payment та Expense. Немає фізичного видалення операцій. Скасовані записи read-only. Для скасування обов’язкова причина.
- Категорії: створення, назва, незмінний код при редагуванні, деактивація/активація, серверна пагінація. Нові витрати запитують лише активні категорії; історична назва береться з Expense.category.

Використано чинні Button, Field, Input, Select, Modal, Notice та CSS charts ReportChart (Dashboard також використовує CSS bars; нова бібліотека графіків не додається). React, JSX, один Axios/QueryClient, чинна auth/CSRF. Модальні заголовки отримують унікальні ID; фінансові діалоги підтримують focus trap, Escape та повернення фокуса.

## Forms та безпека сум

Payment отримує валюту з Invoice. При створенні з Invoice рахунок зафіксовано; показуються серверні сума/оплата/залишок. При PATCH invoice_id та currency не надсилаються. Валідація вводу використовує decimal strings та BigInt; жодні офіційні фінансові підсумки не обчислюються в браузері. Переплата перевіряється також сервером.

Expense використовує project_id=null для company або UUID для project; scope у request відсутній. Валюта при редагуванні не змінюється: ExpenseUpdate її не підтримує. Перенесення між scope доступне лише з відповідними source/destination update permissions; backend перевіряє entity access. Форма з проєкту фіксує project_id та тип.

Зарплата — звичайна company Expense, одна категорія та одна сума. Payroll, конвертації, розподіл загальних витрат не реалізуються.

PATCH Payment та Expense передає `version` в JSON body. При 409 автоматична перезапис/повтор відсутні; показано конфлікт, дані invalidated, для зміни слід закрити форму та відкрити актуальну операцію.

Кожне нове створення має UUID `Idempotency-Key`. Той самий payload після network/timeout/5xx повторюється з тим самим ключем. Подвійний клік блокується ref та pending state. Після невизначеного результату поля форми заблоковані; змінений payload під старим ключем не надсилається.

Невизначені створення також залишаються у фінансовому mutation cache до завершення поточної auth-сесії, тому перехід між сторінками не втрачає запит. Реєстр пропонує повторити саме вихідний payload/key; інше створення того самого типу блокується. Ключі/операції не записуються в localStorage. Після повного перезавантаження вкладки in-memory state втрачається: якщо результат попередньої операції невідомий, потрібна перевірка історії сервера перед новим створенням.

401/403/404/409/422/5xx та network errors мають повідомлення українською. Backend field validation залишається остаточним рішенням. Оптимістичного перерахунку сум немає.

## Invoice та Project Finance

Існуюча вкладка проєкту розширена ProjectFinanceExtension: серверна project summary, категорійні витрати, project-scoped Payments та Expenses. Загальні витрати фірми не додаються до проєкту. Показник названо «Грошовий результат проєкту до загальних витрат».

InvoiceDetails містить Invoice Payments history через окремий endpoint, summary та доступні дії. Старі кнопки «Оплачено» відкривають Invoice/payment workflow; ручна PATCH paid_amount прибрана. InvoiceForm більше не має поля оплачено або локального розрахунку залишку; invoicePayload видаляє paid_amount для створення та редагування. PDF та Acts використовують чинні API/компоненти.

Legacy визначається за reconciliation_status або payment_reconciliation_status=required. Списки/деталі показують «Потрібна звірка оплат», невідомі суми не відображаються як 0. Створення платежу до звірки заблоковане. Reconciliation workflow не вигадується. Dashboard unpaid invoices також враховує reconciliation та payment_status.

## Dynamic RBAC та cache

Жодних нових перевірок назв ролей. Використовуються payments.view/create/update/void, expenses.company.* та expenses.project.*, expense_categories.view/manage, finances.company.view/project.view/debts.view, існуючі projects/clients/invoices permissions.

Company overview додатково потребує доступу до джерел: payments.view, expenses.company.view, expenses.project.view. Project-only витрати запитуються зі scope=project. Entity lookups використовують серверну пагінацію та доступні scoped endpoints; фільтрація всіх даних фірми у браузері відсутня.

Finance query keys включають user ID та актуальні permissions. При зміні користувача/прав cache guard скасовує та видаляє finance/invoice queries і фінансові mutations. Екрани/форми remount за auth scope. Logout/session expiry очищає фінансові дані. При 403/404 error state приховує попередні дані. Остаточний RBAC забезпечує backend.

Після фінансових змін invalidated finances, invoices, reports, projects, dashboard. Використовується єдиний QueryClient. Read requests отримують AbortSignal; API query filters обмежені snapshot OpenAPI whitelist.

## Підключені HTTP-операції

- POST/GET /api/v1/payments
- GET/PATCH /api/v1/payments/{payment_id}
- POST /api/v1/payments/{payment_id}/void
- GET /api/v1/invoices/{invoice_id}/payments
- POST/GET /api/v1/expenses
- GET/PATCH /api/v1/expenses/{expense_id}
- POST /api/v1/expenses/{expense_id}/void
- GET/POST /api/v1/expense-categories
- PATCH /api/v1/expense-categories/{category_id}
- GET /api/v1/finances/overview
- GET /api/v1/finances/cash-flow
- GET /api/v1/finances/debts
- GET /api/v1/finances/projects/{project_id}
- GET /api/v1/finances/expenses/by-category

## Відмінності та межі backend

1. InvoiceCreate/InvoiceUpdate у поточному OpenAPI все ще містять paid_amount. Frontend його не надсилає. Фактичну серверну заборону ручної зміни потрібно перевірити авторизовано.
2. InvoiceRead формально описує paid_amount/outstanding_amount як non-null, але окремі financial summary schemas nullable. Frontend на required reconciliation не вважає ці старі поля підтвердженням.
3. ExpenseUpdate не має currency; UI її блокує. PATCH операцій потребує version у body.
4. GET Payments документує company-wide invoice visibility навіть з project_id. Серверну поведінку для користувача з project-only access потрібно перевірити; при відмові показується error state без попередніх даних. Окремий invoice history endpoint використовується для історії конкретного рахунку.
5. Invoice list APIs не підтримують search: вибір рахунку має серверну пагінацію, без фіктивного пошуку. Projects та Clients підтримують search.
6. Backend не надає updated_by у PaymentRead/ExpenseRead або повну audit timeline. Деталі показують тільки надані created_by_user_id, timestamps, version, voided_by_user_id та reason.
7. Немає підтверджених відсутніх endpoints. Публічна доступність OpenAPI не підтверджує правильність mutation, серверного RBAC, idempotency replay або сформованого PDF.

## Перевірки

Component/integration tests використовують MSW; це не production mock API. Перевірено decimals, null/zero, reconciliation, RBAC, прямий URL, scope isolation, server pagination/sorting, version conflict, partial payment, overpayment, currency, company/project Expense payload, category activation/duplicate code, void reason/CSRF, idempotent retry, duplicate click, navigation після невизначеного створення, cache cleanup та відсутність paid_amount у Invoice payload.

Останній повний прогін: 59 test files, 347 tests passed. Lint: 0 errors, 7 наявних DashboardWidgetCard Fast Refresh warnings. Production build успішний; залишається попередження про chunk >500kB.

Browser smoke через chrome-devtools-cli та ізольований Chromium у /tmp: реальний неавторизований маршрут редиректить на login; synthetic browser fixtures перевірили огляд/Cash Flow/categories/Expenses, viewport 390/768/1440px без переповнення сторінки, діалог 358px при viewport 390px, Escape/повернення фокуса, відсутність horizontal page overflow та console errors. Fixtures не включені у production і не підтверджують live integration. Browser mocks після перевірки видалено. Використано skill chrome-devtools-cli; системний Chrome не був встановлений.

Залишилося для acceptance: авторизовані live CRUD/void/idempotency/version tests, серверний RBAC під різними тестовими користувачами, перевірка реальних legacy invoices та PDF/Acts на актуальному backend. Без тестової сесії ці перевірки не виконані.

## Створені файли

- src/features/finances/__tests__/FinanceUI.test.jsx
- src/features/finances/__tests__/finance.test.js
- src/features/finances/__tests__/finances.api.test.js
- src/features/finances/api/contract.json
- src/features/finances/api/finances.api.js
- src/features/finances/components/ExpenseCategoriesDialog.jsx
- src/features/finances/components/FinanceAnalytics.jsx
- src/features/finances/components/FinanceEntityName.jsx
- src/features/finances/components/FinanceShared.jsx
- src/features/finances/components/OperationDialogs.jsx
- src/features/finances/components/OperationRegister.jsx
- src/features/finances/components/ProjectFinanceExtension.jsx
- src/features/finances/hooks/useFinances.js
- src/features/finances/pages/FinancesPage.jsx
- src/features/finances/utils/finance.js
- docs/stage-11.1-finance-openapi.json
- docs/stage-11.2-finance-status.md
- scripts/check-finance-contract.mjs

## Змінені файли

- src/app/query-client.js
- src/app/router.jsx
- src/components/layout/AppLayout.jsx
- src/components/ui/modal.jsx
- src/features/auth/hooks/useAuth.js
- src/features/dashboard/components/widgets/AnalyticsWidgets.jsx
- src/features/invoices/components/AllInvoicesTable.jsx
- src/features/invoices/components/FinanceSummary.jsx
- src/features/invoices/components/InvoiceDetails.jsx
- src/features/invoices/components/InvoiceForm.jsx
- src/features/invoices/components/InvoicesTable.jsx
- src/features/invoices/components/InvoicesTable.test.jsx
- src/features/invoices/components/ProjectFinanceTab.jsx
- src/features/invoices/hooks/useInvoices.js
- src/features/invoices/pages/InvoicesPage.jsx
- src/features/invoices/utils/invoiceValidation.js
- src/features/projects/pages/ProjectDetailsPage.jsx
- src/features/reports/components/ReportChart.jsx

## Live перевірка авторизованої сесії

Сесію тестового користувача підтверджено: auth/me 200; присутні всі фінансові permissions. Без виведення сум/клієнтів перевірено GET Payments, Expenses, Categories, Overview, Cash Flow, Debts, Expenses by Category та Invoice list: усі 200, pagination/response containers відповідають контракту.

Read-only перевірки через справжній frontend Axios/CSRF layer: pagination/sorting Payments, company/project scope Expenses, active categories, day/month Cash Flow, currency isolation, invoice payment history/server balances, project summary та project invoice list — успішні. Невідомий Payment повертає 403/404. Чотири фінансові сторінки відрендерилися без React error boundary та failed finance queries.

Invoice PDF для одного існуючого рахунку повернув 409; причина поки не встановлена. Це не підтверджує працездатність PDF на всіх рахунках.

Live фінансові записи не створювалися: автоматичний approval review відхилив lifecycle test через збереження незворотних audit/history артефактів. Запитано окреме явне погодження тестового Invoice на 1 грн, Payment/Expense на 0,01–0,02 грн та Category із подальшим void/deactivate. До погодження ці перевірки не виконуються. RBAC під обмеженими обліковими записами ще не перевірений.

## Live mutations після явного дозволу користувача

Користувач явно дозволив створювати тестові рахунки на будь-які суми. Через справжні frontend API functions / Axios / CSRF виконано:

- InvoiceCreate без paid_amount; часткова та повна оплата; серверні confirmed_paid_amount/outstanding_amount/payment_status.
- Payment POST, GET detail, PATCH з version, ідентичний replay Idempotency-Key (той самий ID), відхилення зміненого payload під тим самим ключем, stale version, void та заборона PATCH скасованого платежу.
- Expense company/project POST, detail, PATCH version, stale conflict, idempotent replay, project→company→project transfer та void.
- Category create, duplicate code conflict, rename, reactivate/deactivate.
- Усі створені фінансові операції скасовано: 2 Payments та 3 Expenses. Тестова категорія неактивна. Позначений тестовий Invoice на 1 грн та audit records залишено відповідно до дозволу.

### Запити з помилками

| Запит | Фактичний статус / причина | Оцінка |
| --- | --- | --- |
| GET /api/v1/projects/{project_id}/invoices/{invoice_id}/pdf | 409: `Invoice PDF requires a tax code (ЄДРПОУ or РНОКПП) on the linked client.` | Валідація реквізитів клієнта, не доведена помилка генератора. Заповнити tax code у картці клієнта. |
| POST /api/v1/payments (переплата) | 422: `Paid amount cannot exceed invoice amount.` | Переплату правильно заблоковано; статус відрізняється від 409 у Stage 11.2 ТЗ. Узгодити контракт або повернути 409 на backend. Frontend підтримує обидва. |
| POST /api/v1/payments (змінений payload, той самий ключ) | 409 | Очікуваний захист idempotency. |
| PATCH /api/v1/payments/{id} (застаріла version) | 409 | Очікуваний захист конкурентного редагування. |
| PATCH /api/v1/payments/{id} (voided) | 409 | Очікувана заборона редагування. |
| PATCH /api/v1/expenses/{id} (застаріла version) | 409 | Очікуваний захист конкурентного редагування. |
| POST /api/v1/expense-categories (дублікат code) | 409 | Очікувана перевірка унікальності. |

PDF відтворено на тестовому Invoice `e0af5344-f99b-4f20-aca0-01c81ce92c52`, project `ad416427-2896-486f-adb1-794b3dd8e922`. Request ID: `f78fbd96-fc9b-4eda-9977-a32d222d3b93`. Переплата: request ID `134cfe01-2e01-422a-b00e-b0aecc67d151`.

Frontend виправлено за live-результатами: JSON error у PDF Blob декодується та пояснює відсутній ЄДРПОУ/РНОКПП; переплата з HTTP 422 отримує точне українське повідомлення. Додані regression tests.

Це перевірка повноважного тестового аккаунта. Серверний RBAC під обмеженими користувачами, реальний legacy reconciliation та успішний PDF із повними реквізитами ще не перевірено. Статус Stage 11.2 не змінено на повністю завершений.

Після live-виправлень: 59 файлів / 349 тестів успішно; lint 0 errors (7 наявних warnings); production build успішний (попередження про розмір chunk).
