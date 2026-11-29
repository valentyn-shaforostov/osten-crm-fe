# OSTEN CRM frontend на HOSTiQ

Целевой origin — `https://crm.skarbnytsia-rozvah.store`. API — `https://api.skarbnytsia-rozvah.store/api/v1`. Frontend публикуется из своего GitHub-репозитория, ветка `development`.

## Аудит

| Область | Результат |
| --- | --- |
| Сборка | React 19, Vite 8, JavaScript и JSX, npm и `package-lock.json`. `vite build` создаёт статический `dist/`. SSR и Node-процесс на хостинге не требуются. |
| Node | В `engines` указано `>=20.19.0`. CI собирает на Node 24.19.0. Используйте эту версию для воспроизводимых локальных проверок. |
| Маршрутизация | `createBrowserRouter` работает от корня origin. Apache передаёт вложенные маршруты в `index.html`. Сборка использует отдельный URL-префикс для ассетов каждого релиза. |
| Конфигурация | Один Axios-клиент читает `VITE_API_URL`. Для разработки предусмотрены относительный `/api/v1` и прокси `VITE_API_PROXY_TARGET`. Release-сборка требует абсолютный HTTPS URL с путём `/api/v1` и проверяет его наличие в JS. Значения `VITE_*` доступны браузеру. |
| Авторизация | Axios отправляет запросы с `withCredentials: true`, эквивалентом `credentials: "include"`. Сессию восстанавливает `GET /auth/me`. Токены авторизации в `localStorage` отсутствуют. |
| CSRF | `GET /auth/csrf` идёт с cookie. Клиент хранит ответ в памяти и добавляет `X-CSRF-Token` к защищённым изменениям, включая logout. На распознанную CSRF-ошибку обновляет токен и повторяет запрос один раз. Login, forgot/reset password и invitation acceptance используют публичные endpoints. |
| 401 и 403 | `401` на `/auth/me` означает гостя, `401` на защищённом запросе сбрасывает auth-состояние. Обычный `403` обновляет сведения о правах. |
| Logout и ссылки | Успешный logout завершает серверную сессию и очищает локальное состояние. При сетевой или серверной ошибке интерфейс показывает сбой и позволяет повторить выход. Reset и invitation принимают `?token=…`, хранят токен в памяти и убирают его из адресной строки. Обновление страницы после этого потребует заново открыть ссылку из письма. |
| CI | До этой работы `.github/workflows` отсутствовал. `npm run typecheck` проверяет общий API-клиент и endpoints. Полный JS/JSX `checkJs` выявил накопленные диагностики в UI. Их исправление требует отдельной миграции типов. |

Публичная проверка от 29 ноября 2026 года показала A-записи CRM и API на `45.94.158.225`. AAAA и CNAME в ответах отсутствовали. TLS CRM проходил проверку, корень отдавал листинг каталога с HTTP 200, а `/login` и `/settings/security` возвращали 404. API отдавал гостевой `401` с точным CRM origin и разрешением credentials. Preflight для `POST /auth/logout` разрешил `Content-Type` и `X-CSRF-Token`.

## Настройка cPanel

1. **DNS.** Узнайте IP аккаунта HOSTiQ в cPanel и сравните его с публичным DNS. Если требуется исправление, внесите запись только для `crm` у авторитетного DNS-провайдера. При использовании DNS HOSTiQ доступен Zone Editor. [Домены и DNS в cPanel](https://hostiq.ua/wiki/cpanel-domains/)
2. **Поддомен.** Откройте **Domains**. Проверьте запись для полного имени CRM. Если записи нет, создайте её со снятым флагом **Share document root**.
3. **Изоляция.** Откройте **Manage** для CRM и запишите отображаемый **Document Root**. Сравните его с корнями основного сайта и API, а также с каталогом приложения Passenger. Для CRM нужен отдельный каталог без совпадений и вложенности в любую сторону. Если cPanel предлагает каталог внутри document root основного сайта, уточните у HOSTiQ возможность выделить отдельный корень. В SSH выполните `cd -- '/путь-из-cPanel' && pwd -P` и используйте полученный абсолютный канонический путь. Проверьте содержимое через File Manager с включённым показом скрытых файлов. Существующие `.htaccess` и `index.html` требуют ручной проверки на первом запуске. Архивируйте подтверждённую стартовую заглушку за пределами webroot, если нужно освободить эти имена. Остальные файлы оставьте на месте. [Управление Document Root](https://hostiq.ua/wiki/cpanel-domains/)
4. **TLS.** Проверьте сертификат в **SSL/TLS Status**, включая имя CRM и срок действия. При необходимости запустите AutoSSL, если он доступен на тарифе. Включите **Force HTTPS Redirect** для CRM, если cPanel управляет им на уровне домена. Если панель записывает правила в `.htaccess`, согласуйте итоговый файл с шаблоном в репозитории перед запуском. [SSL/TLS Status](https://docs.cpanel.net/cpanel/security/ssl-tls-status/)
5. **SSH.** Уточните SSH hostname, порт и доступность подключения из GitHub Actions. HOSTiQ указывает порт 21098 для виртуального хостинга, используйте порт своего аккаунта. Создайте отдельную пару ключей для CI и авторизуйте публичный ключ в **SSH Access**. Сверьте ключ сервера и его fingerprint по доверенному каналу у HOSTiQ. Для нестандартного порта запись `known_hosts` начинается с `[hostname]:port`. Проверьте наличие `bash`, `flock`, GNU `tar` и `mv`, а также `curl` и возможность исходящего HTTPS на CRM с сервера. [SSH на HOSTiQ](https://hostiq.ua/wiki/ssh-connect/)
6. **Маркер назначения.** Выполните команду ниже по SSH только из проверенного каталога CRM. Перед запуском убедитесь, что `index.html`, `.htaccess` и `__osten_releases` свободны либо уже принадлежат этому процессу публикации.

   ```sh
   cd -- '/канонический-путь-из-cPanel'
   pwd -P
   ls -la
   (set -C; printf '%s\n' 'https://crm.skarbnytsia-rozvah.store' > .osten-frontend-target)
   ```

7. **Apache.** Первый релиз устанавливает [шаблон](../deploy/.htaccess), если файла ещё нет. Для него нужны `mod_rewrite`, `mod_dir` и разрешённые в `.htaccess` директивы `FileInfo`, `Indexes` и `Options -Indexes`. `mod_headers` добавляет запрет кеширования без перепроверки для HTML и `Referrer-Policy`. Шаблон исключает из SPA fallback служебные пути и каталог ассетов, сохраняя доступ к `/.well-known` для сертификатов. Файлы `.htaccess` у предков каталога также могут влиять на обработку запросов. Если результат — HTTP 500, проверьте **Metrics → Errors** и доступность этих директив с HOSTiQ.

## GitHub Environment

Создайте **Settings → Environments → frontend-production** в репозитории frontend. Разрешите запуск из `development`. При наличии в тарифе можно включить обязательного ревьюера и защитить `development` от непроверенных изменений. [Настройки GitHub Environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments)

| Environment Secret | Значение |
| --- | --- |
| `FRONTEND_SSH_PRIVATE_KEY` | Полный закрытый ключ CI для неинтерактивного SSH. |
| `FRONTEND_SSH_KNOWN_HOSTS` | Проверенная запись SSH host key в формате `known_hosts`. |

| Environment Variable | Значение |
| --- | --- |
| `FRONTEND_SITE_ORIGIN` | `https://crm.skarbnytsia-rozvah.store`, без завершающего слеша |
| `FRONTEND_API_URL` | `https://api.skarbnytsia-rozvah.store/api/v1` |
| `FRONTEND_SSH_HOST` | Фактический SSH hostname |
| `FRONTEND_SSH_PORT` | Порт SSH из данных аккаунта |
| `FRONTEND_SSH_USER` | SSH-пользователь аккаунта |
| `FRONTEND_DOCUMENT_ROOT` | Канонический абсолютный путь CRM, подтверждённый в cPanel и SSH |

## Ручная публикация и откат

1. После ревью добавьте workflow и скрипты в защищённую ветку `development`. GitHub также требует наличия файла с `workflow_dispatch` в default branch, чтобы зарегистрировать ручной запуск. В интерфейсе **Actions → Frontend Deploy → Run workflow** выберите `development`, операцию `publish` и полный 40-символьный SHA коммита из `development`, содержащего эту реализацию. [GitHub workflow_dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
2. Workflow проверяет полный SHA и принадлежность истории `development`, запускает `npm ci`, lint, проверку типов API и тесты. Затем собирает артефакт и проверяет HTML, JS, CSS и адрес API.
3. По SSH передаётся архив `dist/`. Скрипт проверяет маркер, берёт серверную блокировку, распаковывает архив во временный каталог и публикует новый каталог `__osten_releases/<SHA>-<run_id>-<attempt>/`. После проверки ассетов по HTTPS он атомарно заменяет `index.html`. Затем сверяет HTML главной и прямых маршрутов с опубликованным файлом по HTTPS. При ошибке после переключения восстанавливает прежний HTML. При первом запуске с ошибкой удаляет только созданные этим запуском активный HTML и шаблон Apache.
4. Для ручного отката откройте тот же workflow с операцией `rollback` и укажите ID предыдущего рабочего релиза из Summary успешного запуска. Пересборка для отката не нужна. Те же HTTPS-проверки действуют для восстановления. Если процесс прервался принудительно после смены HTML, используйте этот же откат после проверки активной страницы.
5. Старые ассеты остаются доступными открытым вкладкам. Контролируйте квоту и вручную очищайте только подтверждённые неиспользуемые каталоги внутри `__osten_releases`, сохраняя текущую и предыдущую рабочую версии. Существующий посторонний `index.html` или несовпадающий `.htaccess` останавливают публикацию.

## Команды проверки

Из корня репозитория на Node 24.19.0:

```sh
npm ci
npm run lint
npm run typecheck
npm test
VITE_API_URL=https://api.skarbnytsia-rozvah.store/api/v1 \
  FRONTEND_RELEASE_ID="$(git rev-parse HEAD)-0-1" npm run build:release
```

Обычная локальная сборка через `npm run build` пригодна для Vite Preview. У release-сборки ассеты ожидаются по префиксу релиза, который создаёт скрипт публикации. Для публичной проверки без вывода cookie используйте:

```sh
site=https://crm.skarbnytsia-rozvah.store
api=https://api.skarbnytsia-rozvah.store/api/v1
dig +short crm.skarbnytsia-rozvah.store A
dig +short crm.skarbnytsia-rozvah.store AAAA
for route in / /settings/security /login /forgot-password /reset-password /accept-invitation; do
  curl -fsS -o /dev/null -w "%{http_code} $route\n" "$site$route"
done

curl -sS -D - -o /dev/null -X OPTIONS "$api/auth/logout" \
  -H "Origin: $site" -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type,x-csrf-token' |
  awk 'tolower($0) ~ /^(http\/|access-control-|vary:)/'

curl -sS -D - -o /dev/null "$api/auth/me" -H "Origin: $site" |
  awk 'tolower($0) ~ /^(http\/|access-control-|vary:)/'
```

Проверьте в браузере после публикации:

- Откройте CRM в чистом профиле и перейдите прямо на `/settings/security`. Сеть должна вернуть HTML с HTTP 200, приложение — показать login для гостя. Войдите существующим owner. Убедитесь, что открылся исходный маршрут, а после reload `GET /auth/me` вернул профиль.
- В Network и Storage проверьте атрибуты session cookie без копирования значений. Ожидаются `HttpOnly`, `Secure`, API-совместимый `Path` и Domain. Host-only cookie для `api.skarbnytsia-rozvah.store` достаточно. Два HTTPS-поддомена являются same-site, хотя их origin различаются. `SameSite=Lax` совместим с этой схемой. Сравните фактический `SameSite` с политикой бекенда и проверьте, что cookie уходит на API. Для переноса на другой registrable domain потребуется отдельная браузерная проверка сторонних cookie.
- Убедитесь, что `GET /auth/csrf` использует текущую сессию и возвращает токен в JSON. Для контракта с токеном только в заголовке API должен явно выставить `Access-Control-Expose-Headers` для `X-CSRF-Token`. Проверенный гостевой ответ экспонирует `X-Request-ID`, а заголовки аутентифицированного CSRF-ответа предстоит проверить. Если API ставит отдельную CSRF cookie, проверьте её Domain, Path, Secure и отправку вместе с `X-CSRF-Token` по фактическому контракту.
- Выполните logout, проверьте `204`, очищение или инвалидирование сессии и `401` на `/auth/me` после reload. Для пользователя с ограниченными правами проверьте обычный `403` без завершения сессии.
- Через выделенную тестовую учётную запись пройдите забытие и сброс пароля и принятие приглашения. Письма должны указывать на CRM, пути `/reset-password` и `/accept-invitation` с `token`. Проверьте действие валидной ссылки и отклонение просроченной или уже использованной. Используйте фактические письма бекенда. Значения cookie, CSRF, пароли, одноразовые ссылки и HAR в GitHub Actions не выводятся.

## Автоматизация и перенос

Push в `development` запускает `Frontend Deploy` с точным SHA события. Workflow выполняет те же проверки, сборку и публикацию, что и ручной `publish`. `actions/setup-node` кеширует скачанные npm-пакеты по `package-lock.json`. Установка всегда выполняется через `npm ci`.

Ручные и автоматические запуски используют одну очередь `frontend-production`. Начатая публикация продолжает работу. После загрузки и проверки ассетов автоматический запуск повторно запрашивает актуальный SHA ветки у GitHub и разрешает серверу переключить HTML только при совпадении SHA. При расхождении запуск отмечает пропуск в Summary. Ручные `publish` и `rollback` сохраняют возможность выбрать версию. [Конкурентные запуски GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)

Для другого хостинга сохраните статический Vite build, настройте эквивалент SPA fallback и атомарное переключение HTML. При смене origin нужно сверить с владельцем API допустимый CORS origin и адреса в письмах.

Локальная сборка показала основной JS около 1,22 МБ до gzip и 343 КБ после gzip. Vite предупреждает о размере чанка. Время загрузки на HOSTiQ будет зависеть от сжатия и кеширования.

На shared hosting доступность SSH из GitHub Actions, права Apache и доступность исходящего HTTPS зависят от тарифа и конфигурации аккаунта. При ограничении SSH по IP используйте runner с разрешённым исходящим адресом. Ключ пользователя cPanel обычно имеет права этого аккаунта, поэтому выделение Document Root и проверка маркера защищают от ошибки пути, а изоляция прав требует отдельного аккаунта или ограниченного пользователя, если тариф их поддерживает. Если используется CDN, настройте перепроверку HTML по путям SPA. Кеш, который игнорирует `Cache-Control`, может сорвать HTTPS-проверку и видимый откат.
