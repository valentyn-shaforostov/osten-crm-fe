# Завдання та події в OSTEN CRM

Реалізацію звірено з файлами `docs/tasks-events-frontend.md`, `docs/tasks-events-import.md` і `docs/tasks-events.openapi.json` у backend-репозиторії. Інтеграційний стенд використовував поточний FastAPI, міграцію `20261216_0041_work.py` і тимчасову схему ізольованої PostgreSQL 16.

## Звичайна робота в CRM

- Для створення достатньо назви до 255 символів. Виконавець завдання, відповідальний події, клієнт і проєкт можуть бути відсутні. Тип і межі події також необов’язкові.
- Обидві форми підтримують локацію, кореспонденцію, власні текстові теги й розрахунковий час у форматі ГГ:ХХ. Порожнє поле часу зберігається як `null`, `00:00` як 0. Наприклад, `25:30` зберігається як 1530 хвилин. Облік фактичного та оплачуваного часу ведеться окремо.
- Для завдання доступні календарні `start_date` і `end_date` та точний кінцевий строк `due_at`. Однакові календарні дати допустимі. Для події доступні незалежні початок і завершення, включно з переходом на наступну добу. Дата й час відображаються в Europe/Kyiv.
- Статуси завдання відповідають `TaskStatus`, включно з `in_review` і `canceled`. Події зберігають окремий `EventStatus` та отримали підтримку пріоритету, включно з порожнім значенням. Невідомі історичні автори, постановники й фактичні дати завершення або скасування позначені як «Не зазначено».
- Призначення можна додати, змінити або очистити. Історичний неактивний працівник залишається доступним як поточне призначення з позначкою «Неактивний». Під час PATCH форма надсилає змінені поля. Якщо вибрано проєкт, клієнт визначається через нього. Самостійний клієнт доступний без проєкту.
- Календар передає виключну межу `to`, відображає календарний кінець завдання в секції цілого дня, розрізняє завершені та скасовані події та залишає записи без календарної дати у звичайному списку. Без фільтра за співробітником показуються записи, доступні за правилами сервера.
- У картці клієнта є окремі списки завдань і подій з серверним фільтром `client_id`. У картці проєкту завдання й події читаються за `project_id`. Dashboard використовує Europe/Kyiv для відображення часу.

## Імпорт XLSX

1. Відкрийте **Налаштування → Імпорт даних → Завдання та події**. Виберіть або перетягніть змішаний XLSX. Вкажіть джерело, яке використовували для клієнтів і проєктів. Для історичного формату часовий пояс фіксований, Europe/Kyiv.
2. Після завантаження перегляньте підсумок та рядки. Backend готує нову партію в межах завантаження. Для повторної підготовки наявної партії є окрема дія.
3. Якщо сервер повідомляє про винятки, відкрийте «Переглянути невирішені питання». У «Зіставлення груп» спільний вибір зберігається за серверним `group_id`. Вибір `null` на рівні групи скидає ручне зіставлення. На рівні рядка явний `null` очищає поле, а «Успадкувати» повертає автоматичне значення. Для неоднозначного часу вкажіть явне зміщення в ISO-форматі, наприклад `2026-10-25T03:15:00+03:00`.
4. Для потенційного дубліката відкрийте порівняння з дозволеною наявною карткою. Сервер підтримує `auto`, `create` для окремого запису і `skip`. Точний повтор, який сервер ідентифікував як уже імпортований, зберігає результат `already_imported`.
5. Підтвердьте підсумок готової партії й натисніть «Виконати імпорт». Якщо вкладку закрито, відкрийте ту саму партію в історії та натисніть «Продовжити імпорт». Після завершення звіт дає посилання на створені завдання й події за доступом користувача.
6. Видалення тимчасових даних прибирає Preview, ручні рішення й звіт партії. Створені картки та постійна історія `imported_work` залишаються в CRM.

### Архітектура та маршрути

Використано наявні завантажувач, Axios із CSRF і session cookies, запити React Query, пагінацію, таблиці, метрики, перевірки permission та `runImport`. Третя вкладка має окремі компоненти історії, перегляду, звіту і редагування рядка.

| Метод | Шлях від `/api/v1/imports` |
| --- | --- |
| POST | `/tasks-events?source=…&timezone=Europe%2FKyiv` |
| GET | `?kind=tasks_events` |
| GET | `/{batch_id}`, `/{batch_id}/preview`, `/{batch_id}/statistics`, `/{batch_id}/candidates` |
| PATCH | `/{batch_id}/mappings` |
| PUT | `/{batch_id}/rows/{excel_row}/override` |
| POST | `/{batch_id}/auto-prepare`, `/{batch_id}/confirm`, `/{batch_id}/execute` |
| GET | `/{batch_id}/progress`, `/{batch_id}/report` |
| DELETE | `/{batch_id}/tasks-events?expected_revision=…` |

Upload передає байти XLSX і закодоване ім’я в `X-Import-Filename`. Вхід до партії перевіряє `imports.tasks_events.prepare` і шість доменних прав із серверного контракту. Confirm, execute, progress і report додатково перевіряють `imports.tasks_events.execute`. Після змін використовується остання серверна `revision`. На 409 інтерфейс оновлює партію, зберігає відкритий ручний ввід та чекає рішення оператора.

Виконання починається після явної дії оператора й отримання GET progress. Спільний цикл послідовно надсилає запити з поточною ревізією, очікує завершення оренди з обмеженим polling і зупиняється за термінальним станом або вимогою підтвердження. Після невизначеної відповіді він спочатку уточнює прогрес обмеженою кількістю GET, після чого оператор може продовжити партію. Під час порцій оновлюється progress. Після зупинки оновлюються партія, Preview і Statistics та інвалідуються задачі, події, календар, Dashboard, клієнти, проєкти й звіти.

### Межі API 0041

- Preview і Report підтримують `entity_type`, `status` і `exceptions_only`. Окремі серверні фільтри за попередженнями або потенційними дублікатами відсутні. Такі ознаки показані в деталях рядка.
- Для груп API повертає загальну кількість рядків і кандидатів. Розподіл групи за завданнями й подіями, стабільний серверний фільтр рядків за `group_id` і клієнт кожного кандидата відсутні. Поточний проєкт та його клієнт доступні в деталях рядка через звичайний API проєкту.
- Потенційні дублікати надходять як UUID. Порівняння завантажує дозволену картку за її доменним маршрутом. API не має дії прив’язування довільного кандидата як уже імпортованого.
- У списку подій API не підтримує фільтр `priority`. Пріоритет показано в списку, картці, формі й календарі. Додаткові поля календарної події завантажуються під час відкриття її деталей.
- API статистики повертає розподіл статусів, але не повертає агрегатів пріоритетів. У списку партій прогрес і помилки завантажуються за дією «Показати» для підтверджених, активних і термінальних партій.

## Перевірка

- Chromium і WebKit виконали повний браузерний імпорт окремих XLSX на 1283 рядки. Кожна партія створила 1199 завдань і 84 події, помилок 0. Для кожної backend прийняв 257 викликів execute. Перетинів запитів у межах партії в журналі backend немає. В обох прогонах перехоплено й перервано один execute-запит, після чого оператор перезавантажив сторінку та продовжив імпорт. Повторні партії після оптимізації інтерфейсу також завершилися після перезавантаження, відновившись із 490 і 465 оброблених рядків відповідно.
- Playwright перевірив створення, призначення й очищення відповідального, порожній час події, нульову і понаддобову тривалість, CSRF, HttpOnly cookie, XLSX байти, параметр timezone, показ винятку DST, відкриття обох типів з Report, календар з браузерним поясом America/Los_Angeles та видалення тимчасової партії. Перевірка ширини Preview пройшла при 320, 375, 390, 430, 768, 1024 та 1440 px в обох рушіях.
- У Chromium додатково перевірено виправлення неоднозначного часу, відновлення після HTTP 409 зі збереженням вводу й повторну підготовку. Десять backend API-тестів перевірили, зокрема, групові рішення, дублікати, права доступу, аварійне відновлення і відкочування окремого запису.
- Vitest пройшов 406 тестів у 70 файлах, включно з перевірками існуючих імпортів клієнтів і проєктів. ESLint завершився без помилок, з дев’ятьма попередженнями React Fast Refresh. Typecheck, `git diff --check` і production build пройшли. Окремого скрипту форматування в package.json немає.
- У Chromium додатково відкрито обидві наявні вкладки імпорту та завантажено синтетичні XLSX клієнтів і проєктів до сторінок партій. Повний браузерний Execute для цих двох форматів, перезапуск Passenger і PostgreSQL 10.23 окремо не перевірялися.

Скріншоти синтетичного стенда збережено в `artifacts/ui-qa/work-import/`.

| Екран | Desktop | Mobile |
| --- | --- | --- |
| Завдання | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-imported-task.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-tasks.png) |
| Подія | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-imported-event.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-events.png) |
| Календар | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-calendar.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-calendar.png) |
| Preview | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-preview.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-preview.png) |
| Виняток DST | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-exceptions.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-exceptions.png) |
| Прогрес | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-progress-final.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-progress-final.png) |
| Звіт | [Chromium](../artifacts/ui-qa/work-import/chromium-desktop-report.png) | [WebKit](../artifacts/ui-qa/work-import/webkit-mobile-report.png) |

### Змінені файли

- Задачі — `src/features/tasks/api/tasks.api.js`, `hooks/useTasks.js`, `utils/taskLabels.js`, `utils/taskValidation.js`, `utils/taskValidation.test.js`, `components/TaskForm.jsx`, `components/TasksTable.jsx`, `components/TasksKanban.jsx`, `components/ProjectTasks.jsx`, `components/TaskTimeTracking.jsx`, `pages/TaskDetailsPage.jsx`, `pages/TasksPage.jsx`.
- Події — `src/features/events/api/events.api.js`, `components/EventForm.jsx`, `components/EventRescheduleDialog.jsx`, `components/EventsTable.jsx`, `components/ProjectEvents.jsx`, `pages/EventsPage.jsx`, `pages/EventDetailsPage.jsx`, `utils/eventLabels.js`.
- Спільні поля й пов’язані записи — `src/features/work/{fields.js,WorkFields.jsx,useAssignmentOptions.js,ClientWork.jsx}`, `src/features/clients/pages/ClientDetailsPage.jsx`.
- Календар і Dashboard — `src/features/calendar/{components/CalendarAgenda.jsx,pages/CalendarPage.jsx,utils/calendarDates.js,utils/calendarDates.test.js,utils/calendarMapper.js,utils/calendarMapper.test.js}`, `src/features/dashboard/components/{DashboardWidgetCard.jsx,widgets/ListWidgets.jsx}`.
- Імпорт — `src/features/imports/{api.js,model.js,execution.js,execution.test.js,DirectoryPicker.jsx,ImportNavigation.jsx,UploadForm.jsx,ImportsPage.jsx,WorkImportsPage.jsx,WorkReview.jsx,WorkRowEditor.jsx,workModel.js}`.
- Навігація — `src/app/router.jsx`, `src/features/settings/components/settingsSections.js`.
