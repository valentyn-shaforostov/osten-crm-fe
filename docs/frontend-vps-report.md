# Остаточний звіт про перехід OSTEN CRM Frontend на VPS

Зміни виконані локально. Архітектура production складається зі статичного релізу Vite, Nginx і reverse proxy до FastAPI на тому самому HTTPS origin. Інструкція для клієнта, VPS та GitHub Environment є в [Frontend VPS Deployment Guide](frontend-vps-deployment.md).

## Стек і залежності

| Компонент | До | Після |
|---|---|---|
| Node.js / npm | Мінімум Node.js 20.19 | Node.js 24.19.0 LTS / npm 11.17.0 локально |
| React / React DOM | 19.3.1 | 19.3.1 |
| Vite / Rolldown | 8.3.5 / 1.2.15 | 8.4.4 / 1.5.1 |
| React Router | 7.18.4 | 7.18.8 |
| Axios / follow-redirects | 1.20.0 / 1.16.1 | 1.22.0 / 1.16.3 |
| React Hook Form / resolvers / Zod | 7.91.0 / 5.9.2 / 4.6.7 | Ті самі версії |
| TanStack Query / dnd-kit | 5.104.5 / 6.3.1 | Ті самі версії |
| Tailwind CSS / Lucide | 4.3.3 / 1.61.0 | Ті самі версії |
| Vitest / Testing Library React / jsdom / MSW | 4.1.12 / 16.3.3 / 29.1.1 / 2.15.0 | Ті самі версії |
| ESLint | 10.13.0 | 10.17.0 |
| Manrope | Віддалений Google Fonts | Локальний Manrope Variable 5.3.2 |

UI, таблиці, календар і графіки використовують власні React-компоненти, Tailwind, SVG/CSS і dnd-kit там, де потрібне перетягування. Lockfile збережено. npm audit виявив 9 проблем у вихідному lockfile, включно з Vite, Router, ESLint і транзитивними залежностями. Після точкових виправлень npm повідомив про 0 відомих уразливостей.

## Сумісність і продуктивність

- OpenAPI згенеровано з актуального локального FastAPI. Зіставлено 85 операцій, включно із сесіями, правами, Dashboard, часом, імпортом, фінансами й звітами. CI перевіряє 60 операцій за зафіксованими контрактами та типи API-клієнта. Живу схему можна передати аргументом `npm run check:contracts -- /path/to/openapi.json`. Окремий повний аудит кожної мутації контрактом OpenAPI не виконувався.
- Використано фактичні поля прогресу й ревізію сервера. Execute послідовний, без ліміту числа порцій. Для Execute таймаут 65 секунд, з урахуванням бюджету backend до 45 секунд. Зберігаються запит Progress для звірки стану, обробка активної оренди й оновлення даних після серії порцій.
- Шаблон авторизованої CRM завантажується за потреби. Невеликі спільні модулі Rolldown вбудовує в чанки в межах обмеженого бюджету дублювання. Великі розділи залишаються lazy. Шрифти подаються з VPS, основні український і латинський набори завантажуються через preload.
- Списки, що підтримують серверну пагінацію, використовують наявні параметри backend. Для глибокої сторінки незавершених проєктів при нульовій кількості завершених збігів виконується прямий запит заданої сторінки. За наявності завершених збігів використовується наявний пакетний обхід відсортованого списку. Фільтр API приймає один точний статус, тому цей випадок має вищу вартість.
- Запити Dashboard і списків/агрегатів активностей скасовуються при зміні параметрів чи виході зі сторінки. Секундний лічильник у вкладці часу оновлює лише підпис активного таймера. Браузерний кеш Query очищається при завершенні сесії. Застарілі HTTP-відповіді і CSRF-токени попередньої сесії відкидаються.
- Розрахунки звітів, оплачуваність історичних активностей і динамічний RBAC залишилися в чинних API та бізнес-компонентах. Зовнішній шрифт із production видалено. При ширині 568 px виправлено переповнення фільтрів співробітників.

## Benchmark

Локальний macOS arm64, Node.js 24.19.0, Chromium, Playwright 1.66.1 і Lighthouse 13.9.1. Вихідна збірка з HEAD `cca66d8`. Заміри зроблено до окремого оновлення Axios з 1.20.0 до 1.22.0. Для браузера і Lighthouse використано три повтори кожного варіанта в кожному профілі, наведено медіани. Для захищених екранів використано детерміновану підміну API з 3 000 синтетичних проєктів і активностей. Статичні файли подав локальний HTTP-сервер. Тестовий сервер Nginx перевірявся окремо по HTTPS. Час сторінки фіксувався до появи заголовка або першого рядка таблиці. Для пам’яті наведено JS heap вкладки через CDP після network idle, а не RSS Chromium чи RAM VPS.

| Метрика | До | Після | Зміна |
|---|---:|---:|---:|
| Усі опубліковані HTML і assets | 1 561 КБ | 1 702 КБ | +9,0% |
| JS-чанки | 131 | 106 | −25 |
| Initial JS gzip, усі JS запити /login | 211,5 КБ | 205,9 КБ | −2,6% |
| Initial CSS gzip, /login | 12,73 КБ | 16,50 КБ | +29,6% |
| Build duration, Vite, три пуски | 0,424 с | 0,467 с | +0,043 с |
| Initial requests, /login | 20 | 14 | −30% |
| Усі запити Dashboard / Projects / Activities | 31 / 51 / 44 | 28 / 44 / 40 | −3 / −7 / −4 |
| API Dashboard / Projects / Activities | 7 / 10 / 6 | 7 / 10 / 6 | 0 |
| API, Projects сторінка 100 | 29 | 10 | −19 |
| FCP desktop / mobile, /login | 408 / 1 398 мс | 290 / 1 052 мс | −118 / −346 мс |
| LCP desktop / mobile, /login | 1 246 / 5 801 мс | 1 060 / 5 405 мс | −186 / −396 мс |
| TBT desktop / mobile, /login | 0 / 21 мс | 0 / 0 мс | 0 / −21 мс |
| CLS desktop / mobile, /login | 0,152 / 0,063 | 0,152 / 0,000 | 0 / −0,063 |
| Заголовок /login desktop / mobile | 596 / 1 053 мс | 874 / 859 мс | +278 / −194 мс |
| Dashboard desktop / mobile | 1 042 / 980 мс | 873 / 854 мс | −169 / −126 мс |
| Projects desktop / mobile | 991 / 987 мс | 870 / 852 мс | −121 / −135 мс |
| Activities desktop / mobile | 1 045 / 1 164 мс | 855 / 857 мс | −190 / −307 мс |
| JS heap Dashboard desktop / mobile | 5,55 / 6,11 МБ | 6,16 / 5,68 МБ | +0,61 / −0,43 МБ |
| JS heap Projects desktop / mobile | 6,92 / 7,07 МБ | 7,97 / 7,39 МБ | +1,05 / +0,32 МБ |
| JS heap Activities desktop / mobile | 5,47 / 6,14 МБ | 5,87 / 6,36 МБ | +0,40 / +0,22 МБ |
| Локальний аналог CI з кешованим npm ci | 60,46 с | 48,07 с | −20,5% |

Найбільший початковий чанк до змін був 131,62 КБ gzip. Після змін найбільший чанк має близько 162,8 КБ gzip, у HTML залишається невеликий entry і два modulepreload. Для всього маршруту /login потрібні менше запитів і менше сумарного JS gzip. Захищені сторінки завантажують приблизно на 6 КБ більше gzip JS, при цьому запитів менше. Загальний розмір зріс через додавання локальних шрифтів і дублювання частини малих модулів. Vite повідомляє про один чанк понад 500 КБ до gzip. Зниження JS heap не є загальним для всіх сторінок. Desktop CLS лишається в зоні, що потребує покращення.

Production React commit count на Desktop Dashboard / Projects / Activities дорівнював 7 / 6 / 5 до та після. CDP TaskDuration зменшився зі 127 / 142 / 116 мс до 117 / 130 / 111 мс. Окремі тривалості React render/commit і повний RSS браузера не вимірювалися. У списках проєктів і активностей із 3 000 записів одночасно відображалися 20 рядків. Локальний аналог CI включав npm ci з прогрітим кешем, lint, API typecheck, Vitest і build. Фінальний варіант також включав контрактну перевірку й перевірку пакета. Реальний GitHub Actions runner та його час не вимірювалися.

## Перевірки

| Перевірка | Результат |
|---|---|
| npm ci / production release build / git diff --check | Пройдено |
| ESLint | 0 помилок, 9 наявних попереджень Fast Refresh |
| API typecheck | Пройдено |
| Frontend Vitest | 72 файли, 424 passed, 0 failed, 0 skipped |
| Ізольовані тести backend | 65 passed для імпортів та сховища авторизації |
| Браузер з FastAPI і PostgreSQL 16.16 | Запрошення власника, reset, login, logout, відновлення сесії, Secure/HttpOnly cookie, права і відкриття 17 екранів |
| Чотири імпорти | Синтетичні XLSX, підготовка тестових партій через API. UI виконав 202 → 200, 2 → 3 оброблених рядки й послідовні очікувані ревізії. Report повернув 3 створених записи в кожній партії |
| Responsive Chromium | 410 перевірок, 10 розмірів, 0 переповнень. Пройдено інтерактивні сценарії і тест масштабування 115%. Окремо перевірено імпорт на 7 ширинах |
| Ubuntu 24.04 / Nginx | nginx -t, HTTPS, прямі SPA routes, MIME JS/CSS/шрифтів, 404 для відсутнього asset, кешування, відхилення пошкодженого пакета, доступність попереднього lazy chunk, rollback при HTTP 503 і ручне перемикання |
| Локальний SSH | Публікація через фактичний SSH-клієнт і sshd, відмова при відсутньому known_hosts, активація з перевіркою main через синтетичну відповідь GitHub API |

## Передача

- Прибрано Apache-конфіг, старий діагностичний скрипт та стару інструкцію. Production workflow використовує `main`, GitHub context та Environment. `development` і PR до `main` запускають CI.
- Release tooling створює точний SHA, manifest SHA-256, папку релізу і атомарно оновлює `current`. Маркер пов’язує каталог із HTTPS origin, flock серіалізує публікацію, збережено rollback і ротацію. Наявні frontend-релізи доступні за версійною URL для старих вкладок.
- Основні зміни згруповані у `.github/workflows/frontend-deploy.yml`, `deploy/`, `scripts/`, `.nvmrc`, `.env.example`, npm lockfile, Vite/HTML та модулях auth, dashboard, activities, projects, imports, users і tasks. Контракти, інструкція та цей звіт знаходяться в `docs/`.
- У відстежуваних файлах робочого дерева не знайдено XLSX або приватних ключів. Налаштування клієнта зводиться до підготовки VPS і `frontend-production` за інструкцією. Реальний VPS, DNS, GitHub Environment, пошта, клієнтські дані та новий репозиторій не використовувалися. Commit і push не виконувалися. Перевірка клієнтських файлів і приватних ключів стосується робочого дерева. Історія Git не переписувалась.

<details>
<summary>Повний перелік змінених файлів</summary>

```text
M	.env.example
M	.github/workflows/frontend-deploy.yml
M	README.md
D	deploy/.htaccess
M	deploy/publish.sh
M	deploy/ssh-release.sh
D	docs/frontend-deployment-hostiq.md
M	docs/stage-11.2-finance-status.md
M	docs/tasks-events-frontend.md
M	index.html
M	package-lock.json
M	package.json
M	scripts/build-frontend-release.mjs
D	scripts/check-finance-contract.mjs
M	scripts/check-responsive.mjs
D	scripts/diagnose-hostiq-rewrite.sh
M	src/api/client.js
M	src/api/client.test.js
M	src/app/router.jsx
M	src/features/activities/api/activities.api.js
M	src/features/activities/hooks/useActivities.js
M	src/features/auth/api/auth.api.js
M	src/features/auth/hooks/useAuth.js
M	src/features/auth/hooks/useAuth.test.jsx
M	src/features/auth/hooks/useSessions.js
M	src/features/dashboard/api/dashboard.api.js
M	src/features/dashboard/hooks/useDashboard.js
M	src/features/imports/ActivityImportsPage.jsx
M	src/features/imports/ClientImportsPage.jsx
M	src/features/imports/ImportsPage.jsx
M	src/features/imports/api.js
M	src/features/imports/execution.js
M	src/features/imports/execution.test.js
M	src/features/projects/api/projects.api.js
M	src/features/projects/api/projects.api.test.js
M	src/features/tasks/components/TaskTimeTracking.jsx
M	src/features/users/pages/UsersPage.jsx
M	src/main.jsx
M	src/styles/globals.css
M	vite.config.js
A	.nvmrc
A	deploy/check-nginx-release.sh
A	deploy/nginx-headers.conf
A	deploy/nginx.conf
A	docs/backend-vps-contract.json
A	docs/frontend-vps-deployment.md
A	docs/frontend-vps-report.md
A	public/assets/manrope-OFL.txt
A	scripts/check-api-contract.mjs
A	scripts/check-frontend.sh
```

</details>
