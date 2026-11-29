# Osten CRM Frontend

Основа frontend-застосунку CRM для юридичної компанії. Проєкт побудований на React і Vite та використовує серверні сесії FastAPI через `HttpOnly` cookie. JWT і зберігання токенів у `localStorage` не використовуються.

## Вимоги

- Node.js 20.19 або новіший
- npm 10 або новіший
- FastAPI backend, доступний локально або через налаштований API URL

## Встановлення та запуск

```bash
npm install
cp .env.example .env
npm run dev
```

Застосунок буде доступний за адресою [http://localhost:5173](http://localhost:5173). За замовчуванням запити до `/api` проксіюються на `http://localhost:8000`, тому під час локальної розробки cookie працюють у межах одного frontend origin.

Доступні команди:

```bash
npm run dev        # development server
npm test           # одноразовий запуск Vitest
npm run test:watch # тести у watch mode
npm run lint       # ESLint
npm run build      # production build у dist/
npm run preview    # локальний перегляд production build
```

## Конфігурація середовища

```env
VITE_API_URL=/api/v1
VITE_API_PROXY_TARGET=http://localhost:8000
```

`VITE_API_URL` задає base URL єдиного Axios-клієнта. Для рекомендованого локального сценарію залиште `/api/v1`, а адресу FastAPI вкажіть у `VITE_API_PROXY_TARGET`. Якщо frontend і backend розгорнуті на різних origin, backend також має правильно налаштувати CORS із credentials та атрибути `Secure`/`SameSite` session cookie.

Не розміщуйте секрети у змінних `VITE_*`: Vite додає їх до браузерної збірки.

## Контракт аутентифікації

Frontend очікує такі endpoint-и від FastAPI:

| Метод | Endpoint | Призначення |
| --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Перевірка email/password і створення сесії |
| `GET` | `/api/v1/auth/me` | Поточний користувач або `401` |
| `GET` | `/api/v1/auth/csrf` | CSRF-токен чинної сесії |
| `POST` | `/api/v1/auth/logout` | Відкликання сесії, успішна відповідь `204` |
| `POST` | `/api/v1/auth/change-password` | Зміна власного пароля |
| `POST` | `/api/v1/auth/forgot-password` | Запит на відновлення доступу |
| `POST` | `/api/v1/auth/reset-password` | Встановлення пароля за reset-токеном |
| `POST` | `/api/v1/auth/accept-invitation` | Активація запрошеного облікового запису |
| `GET` | `/api/v1/auth/sessions` | Власні активні сеанси |
| `DELETE` | `/api/v1/auth/sessions/{session_id}` | Завершення власного сеансу |
| `POST` | `/api/v1/auth/logout-all` | Завершення всіх власних сеансів |

Axios завжди використовує `withCredentials: true`. Backend встановлює session cookie як `HttpOnly`, тому JavaScript її не читає і не зберігає. Після завантаження `/auth/me` є єдиним джерелом стану аутентифікації.

Після входу або відновлення сесії frontend отримує CSRF-токен. Він зберігається лише в пам'яті та автоматично додається до змінюючих запитів у заголовку `X-CSRF-Token`. Login не запитує session CSRF до створення сесії; очікується, що backend захищає login окремим погодженим механізмом, наприклад перевіркою `Origin`. При розпізнаній CSRF-помилці клієнт лише один раз оновлює токен і повторює запит, що запобігає циклам.

Публічні запити `forgot-password`, `reset-password` і `accept-invitation` не намагаються отримати session CSRF до авторизації. Одноразові токени передаються лише в JSON body, видаляються з адресного рядка після читання і не записуються у browser storage. Для сторінок застосунку встановлено `Referrer-Policy: no-referrer`.

Підтримуються прямий об'єкт користувача або обгортка `{ "user": ... }`, а для CSRF — поля `csrf_token`, `csrfToken`, `token` чи заголовок `X-CSRF-Token`. Якщо фактичний backend-контракт відрізняється, адаптацію слід зробити у `src/features/auth/api/auth.api.js` і `src/api/client.js`.

## Маршрути

- `/login` — форма входу українською мовою; авторизований користувач переходить на `/`.
- `/forgot-password` — публічний запит відновлення доступу.
- `/reset-password?token=...` — публічне встановлення нового пароля.
- `/accept-invitation?token=...` — публічна активація запрошення.
- `/` — захищений dashboard у фірмовому стилі Osten CRM.
- `/settings/security` — захищена зміна пароля та керування власними сеансами.
- `/users` — список співробітників (`users.view`), пошук, фільтри, сортування та пагінація.
- `/users/:userId` — профіль співробітника; редагування, статус і запрошення доступні з `users.manage`.
- `/settings/roles` — ролі й динамічний реєстр дозволів (`roles.manage`).
- `/settings/roles/:roleId` — назва та повний набір дозволів ролі.
- `/clients` — клієнтська база (`clients.view`) із серверним пошуком, фільтрами, сортуванням, пагінацією та архівом.
- `/clients/:clientId` — картка клієнта, контактні особи, нотатки та архівування/відновлення.
- `/leads` — потенційні клієнти (`leads.view`): серверний пошук, фільтри, сортування, пагінація, архів і довідники.
- `/leads/:leadId` — картка звернення, квіз, маркетинг, воронка, нотатки, історія та атомарна конвертація в клієнта і проєкт. Під час створення нового клієнта можна необов’язково додати контактних осіб; вони надсилаються лише у фінальному conversion-запиті. Існуючого клієнта можна обрати серед збігів спеціального conversion API або, за наявності `clients.view`, знайти в клієнтській базі за назвою, телефоном чи email.

Conversion payload передає вибір клієнта у вкладеному об’єкті `client`: `{ mode: "existing", existing_client_id }` для наявного клієнта або `{ mode: "create", data }` для створення нового. Дані проєкту передаються окремим об’єктом `project`; frontend не виконує окремі запити створення клієнта, контактів чи проєкту.
- `/projects` — проєкти фірми (`projects.view`), серверні фільтри, сортування та пагінація.
- `/projects/:projectId` — картка проєкту з головною інформацією, нотатками та історією.
- `/tasks` — робочий список завдань із швидкими представленнями, серверними фільтрами, пошуком, сортуванням і пагінацією.
- `/tasks/:taskId` — картка завдання з чек-листом, коментарями, обліком часу, історією та архівом.
- `/invoices` — рахунки за всіма проєктами (`projects.view` + `invoices.manage`).
- `/projects?view=catalogs` — вбудовані налаштування практик і стадій (`projects.manage_catalogs`).
- `/*` — сторінка 404.

Захищений маршрут чекає завершення `/auth/me`, тому dashboard не відображається до перевірки сесії. Після login користувач повертається лише на раніше запитаний внутрішній маршрут.

Поки API бізнес-модулів не готовий, dashboard відображає лише дані поточного користувача з `/auth/me`. Бокова панель містить доступні маршрути «Головна» та «Безпека», блок користувача і вихід із сесії.

Пароль має містити від 12 до 128 символів. Frontend не вимагає окремих класів символів і не видаляє пробіли. Остаточну перевірку завжди виконує backend.

## Структура

```text
src/
├── api/                    # Axios client, CSRF та endpoint-и
├── app/                    # providers, router і кореневий App
├── components/
│   ├── common/             # спільні компоненти
│   ├── layout/             # AuthLayout і AppLayout
│   └── ui/                 # shadcn/ui-сумісні primitives
├── features/auth/          # API, hook, сторінка і компоненти auth
├── lib/                    # спільні утиліти
├── pages/                  # dashboard і системні сторінки
├── styles/                 # Tailwind globals
└── test/                   # MSW server і test helpers
```

TanStack Query зберігає поточного користувача та керує login/logout mutations. Окремого глобального state manager або дублюючого auth context немає.

Основний layout не має фіксованого обмеження ширини: сторінки клієнтів, проєктів, потенційних клієнтів, рахунків і налаштувань використовують усю доступну ширину екрана. Горизонтальні відступи адаптивно змінюються залежно від viewport, а широкі таблиці зберігають власну горизонтальну прокрутку на малих екранах.

## Users, Roles і RBAC

`/auth/me` є єдиним джерелом ролі та масиву `permissions`. `useAuth` надає `hasPermission`, а `isOwner` застосовується лише для спеціального захисту системної ролі owner. Код ролі не надає адміністративних можливостей сам по собі. Після зміни ролі поточного користувача або дозволів ролі query `/auth/me` оновлюється; будь-яка звичайна відповідь `403` також ініціює оновлення auth-даних без автоматичного logout.

Frontend використовує такі бізнес-endpoint-и відносно `VITE_API_URL`:

| Ресурс | Endpoint-и |
| --- | --- |
| Співробітники | `GET/POST /users`, `GET/PATCH /users/{id}`, `PATCH /users/{id}/status`, `POST /users/{id}/resend-invitation` |
| Ролі | `GET/POST /roles`, `GET/PATCH/DELETE /roles/{id}`, `PUT /roles/{id}/permissions` |
| Реєстр дозволів | `GET /permissions` |
| Клієнти | `GET/POST /clients`, `GET/PATCH /clients/{id}`, `POST /clients/{id}/archive`, `POST /clients/{id}/restore` |
| Контактні особи | `GET/POST /clients/{id}/contacts`, `PATCH/DELETE /clients/{id}/contacts/{contact_id}` |
| Проєкти | `GET/POST /projects`, `GET/PATCH /projects/{id}`, `PATCH /projects/{id}/status`, archive/restore/history |
| Нотатки проєкту | `GET/POST /projects/{id}/notes`, `PATCH/DELETE /projects/{id}/notes/{note_id}` |
| Практики та стадії | `GET/POST/PATCH /project-practices`, `GET/POST/PATCH /project-stages` |
| Рахунки | `GET/POST /projects/{id}/invoices`, `GET/PATCH/DELETE /projects/{id}/invoices/{invoice_id}` |
| PDF рахунку | `GET /projects/{id}/invoices/{invoice_id}/pdf` |
| Фінансова зведена інформація | `GET /projects/{id}/finance/summary` |
| Завдання | `GET/POST /tasks`, `GET/PATCH /tasks/{id}`, окремі status/assignee/archive/restore/history операції |
| Чек-лист і коментарі | task-scoped endpoint-и `/tasks/{id}/checklist` та `/tasks/{id}/comments` |
| Облік часу | `/tasks/{id}/time-entries`, `/time-entries/{id}`, `/time-tracking/active`, `/time-tracking/start`, `/time-tracking/{id}/stop` |
| Dashboard і календарні дані | `/tasks/dashboard`, `/tasks/calendar` |

Спискові API-адаптери приймають масив або обгортки `items`, `users`/`roles`/`permissions`, `data` та метадані `total`/`count`. Дозволи ніколи не задаються статичним production-списком: UI групує всі codes, повернуті реєстром backend, і має українські labels для відомих actions та безпечний fallback для нових.

Під час реалізації backend і локальний OpenAPI на `127.0.0.1:8000` були недоступні. Тому шляхи, назви полів і query parameters Clients, Projects та Invoices, а також шлях реєстру дозволів (`/api/v1/permissions`), треба остаточно звірити з фактичним OpenAPI. API-адаптери підтримують прямі відповіді й типові resource-обгортки та списки `data`/`items`.

## Перевірка інтеграції з FastAPI

Автоматичні тести використовують MSW і не потребують запущеного backend. Із реальним FastAPI потрібно окремо перевірити:

1. Формат успішних відповідей login, me і csrf.
2. Встановлення, надсилання та очищення session cookie.
3. Перевірку `Origin` для login та `X-CSRF-Token` для logout й інших змінюючих запитів.
4. CORS, `Secure` і `SameSite` cookie для обраної схеми розгортання.
5. Формат помилок `401`, `403`, `422`, `429` і `500`.
6. Формат елементів `/auth/sessions`, зокрема назви полів ідентифікатора, `is_current`, `created_at`, `last_active_at` та `expires_at`.

Під час останньої frontend-реалізації OpenAPI на `http://127.0.0.1:8000/openapi.json` був недоступний. Нові auth-контракти реалізовані за специфікацією завдання; їх потрібно звірити з фактичним OpenAPI після запуску FastAPI.

## Stage 10.2 — Звіти та аналітика

Розділ `/reports`: шість напрямів аналітики, URL-фільтри, деталізація TimeEntry, план/факт, клієнтський preview, Excel/PDF через backend та Dynamic RBAC. [Склад модуля, endpoints, перевірки та обмеження](docs/stage-10.2-reports.md).

## Розгортання frontend

[Інструкція для HOSTiQ і GitHub Actions](docs/frontend-deployment-hostiq.md).
