# Клієнти та імпорт з Excel

## Картка клієнта

У розділі **Клієнти** натисніть **Додати клієнта** та вкажіть тип і ПІБ або найменування. Доступні фізична особа, ФОП і юридична особа. Відповідального, податковий номер, контакти, підписанта й нотатки можна залишити порожніми. Податковий номер вводиться як текст, тому початкові нулі зберігаються. У списку й картці порожнє призначення відображається як **Не призначено**.

Дата народження доступна фізичним особам і ФОП. Під час зміни типу на юридичну особу збережена дата очищується в тому самому запиті. Веб-сайт має починатися з `http://` або `https://`. Доступ до контакту — текстове поле профілю, а права визначає RBAC. Теги вводяться по одному на рядок. Щоб знайти клієнтів за тегом, введіть його в загальний пошук. Ті самі поля профілю доступні під час створення клієнта в майстрі конвертації звернення. У PATCH передаються змінені поля. Очищення поля передається як `null`, очищення набору тегів — як `[]`.

## Робота з партією

1. Відкрийте **Налаштування → Імпорт даних → Клієнти → Імпортувати клієнтів**. Вкажіть стабільний ідентифікатор джерела та виберіть чи перетягніть книгу XLSX. Сервер автоматично готує партію. Точний повтор відкриває наявну партію. Повернутися до неї можна з історії.
2. Перевірте зведення. Якщо потрібні виправлення, натисніть **Переглянути невирішені питання** і відкрийте деталі рядка. Порожні необов’язкові поля можна залишити без змін. **Повторно підготувати дані** оновлює план, зберігаючи ручні рішення.
3. Для дублікатів порівняйте рядки Excel. Спільна картка використовує рішення ранішого рядка та пов’язує з ним пізніший. Окремі картки підтверджуються одним рішенням для обох рядків. Можна також зіставити рядок із карткою CRM або виключити його.
4. Якщо податковий номер некоректний, у деталях видно вихідне значення й очікувану довжину. Виправте рядок або натисніть **Імпортувати без податкового номера**, а потім **Зберегти виправлення**. Сервер зберігає вихідне значення в історії походження.
5. Коли план готовий, натисніть **До підтвердження → Підтвердити та імпортувати**. Якщо виконання перервалося, відкрийте партію й виберіть **Продовжити імпорт**. У звіті можна відкрити картку клієнта.
6. Після звірки відкрийте партію та натисніть **Видалити тимчасові дані імпорту**. Видаляються партія, Preview, звіт і чернетки. Створені картки, збережені відомості про походження й аудит залишаються в CRM.

Історична передплата показується десятковим значенням з API без валюти. Рахунки й платежі не створюються.

## Контракти й виконання

Джерела контракту в backend-репозиторії — `docs/client-import.openapi.json`, `docs/client-import-frontend.md` і `docs/client-import.md`.

| Область | Операції відносно `/api/v1` |
| --- | --- |
| Картка клієнта | `GET /clients`, `POST /clients`, `GET /clients/{client_id}`, `PATCH /clients/{client_id}` |
| Збережені партії та XLSX | `GET /imports?kind=clients`, `POST /imports/clients?source=…` |
| Перегляд партії | `GET /imports/{batch_id}`, `GET …/preview`, `GET …/statistics`, `GET …/candidates?field=client` |
| Рішення | `PATCH …/clients` для полів і дій за номером Excel, `PATCH …/mappings` для кандидата, `PUT …/rows/{excel_row}/override` для виключення, `POST …/auto-prepare` для оновлення плану |
| Імпорт | `POST …/confirm`, `POST …/execute`, `GET …/progress`, `GET …/report` |
| Очищення | `DELETE …/clients?expected_revision=…` без тіла |

Бінарне завантаження, Axios, cookie-сесія, CSRF, стани запиту й цикл виконання спільні з імпортом проєктів. Підготовка потребує `imports.clients.prepare` та `clients.view`. Звіт, прогрес і виконання додатково потребують `imports.clients.execute`. Для створення нових карток потрібне `clients.create`.

Мутації передають ревізію, отриману від сервера. За HTTP 409 інтерфейс перечитує дані партії й зберігає чернетку. Повторне збереження можливе після явної звірки. Після підтвердження фронтенд читає прогрес і запускає один execute-запит за раз. Сервер обробляє до п’яти рядків, визначає наступну ревізію та строк резервування порції. Після невідомого результату запиту інтерфейс читає прогрес і чекає на явне продовження. Список клієнтів і довідник оновлюються після виконання.

## Межі API

- Пошук за тегом використовує `GET /clients?search=…`. Ті ж результати можуть збігатися за ім’ям, email або телефоном. Окремих параметрів точного тегу чи фільтра «без відповідального» у схемі немає. Порожній фільтр відповідального показує всіх клієнтів.
- `tags` — масив рядків профілю. Контракт картки не містить адрес, банківських реквізитів та окремого довідника клієнтських тегів.
- Preview підтримує серверний фільтр за одним статусом на запит. Комбіновані фільтри використовують усі відповідні серверні сторінки й дії, визначені сервером. Зведення береться з API статистики.
- Записи звіту містять номер Excel, результат, UUID та помилки. Ім’я, тип і рядок об’єднання звіт доповнює з Preview. Історія клієнтів за контрактом доступна з правом підготовки.

## Інтеграційна перевірка

Playwright працював з Vite, локальним FastAPI й окремою тестовою базою PostgreSQL 16. Chromium і WebKit обробили по синтетичній книзі з 191 запису. Обидва прогони перевірили історію, точне повторне завантаження, автоматичну підготовку, HTTP 409 зі збереженням чернетки, CSRF, підтвердження, 39 послідовних порцій, відновлення після втрати відповіді й перезавантаження, звіт, пошук імпортованої картки у формі проєкту та очищення тимчасових даних. Chromium об’єднав два рядки та очистив некоректний податковий номер. WebKit підтвердив окремі картки та виправив номер.

Ширина документа перевірена в обох браузерах на 320, 375, 390, 430, 768, 1024 та 1440 CSS px. Штатний сценарій імпорту проєктів також пройшов у Chromium і WebKit. Backend-тести клієнтів і клієнтського імпорту на локальному PostgreSQL 16 — 108 успішних перевірок. Конвертацію звернення зі створенням клієнта без відповідального покриває компонентний тест. Повний frontend-прогін — 401 тест у 70 файлах. Typecheck і production build пройшли, ESLint завершився з дев’ятьма наявними попередженнями Fast Refresh.

| Екран | Chromium, desktop / mobile | WebKit, desktop / mobile |
| --- | --- | --- |
| Картка клієнта | [1440](../artifacts/ui-qa/client-import/chromium-desktop-client.png) · [390](../artifacts/ui-qa/client-import/chromium-mobile-client.png) | [1440](../artifacts/ui-qa/client-import/webkit-desktop-client.png) · [390](../artifacts/ui-qa/client-import/webkit-mobile-client.png) |
| Попередній перегляд | [1440](../artifacts/ui-qa/client-import/chromium-desktop-preview.png) · [390](../artifacts/ui-qa/client-import/chromium-mobile-preview.png) | [1440](../artifacts/ui-qa/client-import/webkit-desktop-preview.png) · [390](../artifacts/ui-qa/client-import/webkit-mobile-preview.png) |
| Вирішення дубліката | [1440](../artifacts/ui-qa/client-import/chromium-desktop-exception.png) · [390](../artifacts/ui-qa/client-import/chromium-mobile-exception.png) | [1440](../artifacts/ui-qa/client-import/webkit-desktop-exception.png) · [390](../artifacts/ui-qa/client-import/webkit-mobile-exception.png) |
| Звіт | [1440](../artifacts/ui-qa/client-import/chromium-desktop-report.png) · [390](../artifacts/ui-qa/client-import/chromium-mobile-report.png) | [1440](../artifacts/ui-qa/client-import/webkit-desktop-report.png) · [390](../artifacts/ui-qa/client-import/webkit-mobile-report.png) |

## Змінені файли

| Область | Файли відносно кореня frontend |
| --- | --- |
| Картка, форма, список і фільтри | `src/features/clients/components/ClientForm.jsx`, `ClientFilters.jsx`, `ClientResponsibleSelect.jsx`, `ClientsTable.jsx`, `src/features/clients/pages/ClientDetailsPage.jsx`, `src/features/clients/utils/clientValidation.js`, `src/features/leads/components/LeadConversionWizard.jsx` |
| Клієнтський імпорт | `src/features/imports/ClientImportsPage.jsx`, `ClientImportRows.jsx`, `ClientRowEditor.jsx`, `clientModel.js` |
| Спільні компоненти й API імпорту | `src/features/imports/ImportsPage.jsx`, `UploadForm.jsx`, `ImportNavigation.jsx`, `DirectoryPicker.jsx`, `api.js`, `model.js`, `queries.js`, `shared.jsx` |
| Маршрути та доступ | `src/app/router.jsx`, `src/features/settings/components/settingsSections.js`, `src/lib/permissions.js` |
| Тести | `src/features/clients/components/ClientForm.test.jsx`, `src/features/clients/utils/clientValidation.test.js`, `src/features/imports/ClientImportsPage.test.jsx`, `src/features/imports/ImportsPage.test.jsx`, `src/features/leads/components/LeadConversionWizard.test.jsx` |
| Звіт і знімки | `docs/client-import-frontend.md`, `artifacts/ui-qa/client-import/*.png` |
