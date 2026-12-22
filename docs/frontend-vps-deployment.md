# Розгортання OSTEN CRM Frontend на VPS

Production працює на HOSTiQ з Ubuntu 24.04 LTS. Nginx обслуговує `https://crm.osten.legal` і проксіює API до `127.0.0.1:8000`. Frontend звертається до `/api/v1` на тому самому HTTPS origin. Зміни DNS, TLS, Nginx, backend і бази даних для цього переходу не потрібні.

## Перше розгортання

1. Через консоль HOSTiQ перевірте чинний vhost командою `sudo nginx -T`. Для frontend очікується корінь `/opt/osten-crm/frontend/current`, доступні статичні файли під `/releases/<release-id>/assets/` і проксі для `/api/`. Звірте маршрути з `deploy/nginx.conf`. Перевірте, що анонімний запит `curl -i https://crm.osten.legal/api/v1/auth/me` повертає HTTP 401 і JSON. Якщо чинний vhost не відповідає цій схемі, узгодьте це з адміністратором перед публікацією.
2. Перевірте наявність службового облікового запису й каталогів. Створіть відсутні компоненти на VPS від імені адміністратора.

   ```bash
   id osten-frontend || sudo adduser --disabled-password --gecos '' osten-frontend
   release_root=/opt/osten-crm/frontend
   sudo install -d -o osten-frontend -g osten-frontend -m 0755 "$release_root" "$release_root/releases"
   sudo install -d -o osten-frontend -g osten-frontend -m 0700 /home/osten-frontend/.ssh
   printf '%s\n' https://crm.osten.legal | sudo tee "$release_root/.osten-frontend-target" >/dev/null
   sudo chmod 0644 "$release_root/.osten-frontend-target"
   ```

3. Створіть виділений ключ для Actions на довіреній машині командою `ssh-keygen -t ed25519 -N '' -f osten-frontend-actions`. Додайте рядок `restrict <вміст osten-frontend-actions.pub>` до `/home/osten-frontend/.ssh/authorized_keys`, зберігши наявні записи. Власником файла має бути `osten-frontend`, режим доступу — `0600`. Через довірену консоль HOSTiQ отримайте публічний ключ сервера командою `sudo cat /etc/ssh/ssh_host_ed25519_key.pub`. Запишіть у known_hosts рядок `31.131.24.144 ssh-ed25519 <base64-частина ключа>`. Runner має діставатися TCP 22.
4. У приватному `valentyn-shaforostov/osten-crm-fe` залиште `development` гілкою за замовчуванням. Переносьте зміни в `main` через PR після успішного CI. GitHub Free для приватного репозиторію використовує тут параметри репозиторію. Обмежте доступ на запис довіреними учасниками, оскільки вони можуть змінювати workflows з доступом до Repository Secrets. [Документація GitHub про доступність Environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
5. Відкрийте **Settings → Secrets and variables → Actions**. Додайте наведені Repository Variables і Repository Secrets. Створіть `FRONTEND_DEPLOY_REPOSITORY` останньою, коли будете готові дозволити доставку.

| Repository Variable | Значення |
|---|---|
| FRONTEND_SSH_HOST | `31.131.24.144` |
| FRONTEND_SSH_PORT | `22` |
| FRONTEND_SSH_USER | `osten-frontend` |
| FRONTEND_RELEASE_ROOT | `/opt/osten-crm/frontend` |
| FRONTEND_SITE_ORIGIN | `https://crm.osten.legal` |
| FRONTEND_API_URL | `/api/v1` |
| FRONTEND_DEPLOY_REPOSITORY | `valentyn-shaforostov/osten-crm-fe` |

| Repository Secret | Значення |
|---|---|
| FRONTEND_SSH_PRIVATE_KEY | Повний вміст приватного файла `osten-frontend-actions` |
| FRONTEND_SSH_KNOWN_HOSTS | Рядок з перевіреним публічним SSH host key із кроку 3 |

6. Дочекайтеся успішного CI у PR з оновленим workflow і зробіть merge в `main`. Push після merge запускає автоматичну публікацію. Якщо workflow вже є в `main`, запустіть **Actions → Frontend Deploy → Run workflow**, виберіть `main`, `publish` і введіть повний 40-символьний SHA потрібного коміту з `main`. GitHub бере ручний запуск із workflow, наявного в гілці за замовчуванням, тож оновлений файл має бути і в `development`.
7. Перевірте результат завдання доставки та виконайте `curl -fsS https://crm.osten.legal/release.txt`. Значення має збігатися з ID релізу в підсумку Actions.

## Події GitHub Actions

| Подія | Результат |
|---|---|
| Push у `development` або PR до `main` | CI |
| Push у `main` | CI, потім автоматична публікація за точного збігу назви репозиторію |
| Ручний `publish` із `main` | CI, потім перевірка і збірка вказаного SHA та публікація за точного збігу |
| Ручний `rollback` із `main` | Відновлення збереженого релізу за точного збігу |
| Ручний запуск з іншої гілки або тега | CI |

Без `FRONTEND_DEPLOY_REPOSITORY` або при відмінності від `github.repository` запускається лише CI. В архівному `pkovalev-aim/osten-crm-fe` залиште цю змінну і production-секрети незаданими. CI використовує Node.js 24 LTS, `npm ci`, lint, typecheck, перевірку API-контрактів, регресійні тести, production build і локальну перевірку Nginx. SSH-секрети передаються тільки кроку доставки. Якщо налаштування доставки бракує, Actions вкаже його назву до SSH-підключення.

## Публікація і відновлення

Публікація перевіряє canonical release root, маркер з HTTPS origin, manifest, release ID, публічну доступність entry assets і відсутність конкурентної публікації. Після атомарної заміни current перевіряються HTTPS, HTML маршрутів, MIME, точний release ID, 404 для відсутнього JS і анонімний 401 від API. У разі помилки попереднє посилання відновлюється. При першій невдалій спробі active symlink буде відсутній до успішної публікації. Допоміжні файли релізу можна перевірити на VPS:

```bash
cd /opt/osten-crm/frontend
readlink current
readlink previous
cat current/release.txt
(cd current && sha256sum --strict -c SHA256SUMS)
curl -fsS https://crm.osten.legal/release.txt
```

Для ручного rollback запустіть той самий workflow на main з операцією rollback і наявним release ID (SHA-run_id-run_attempt). Workflow перевірить збережений manifest і повторить HTTPS smoke tests. Nginx видає index.html та release.txt з no-store. Версійні assets кешуються рік як immutable. На диску залишаються п’ять найновіших каталогів, поточний і попередній релізи та каталоги молодші за сім діб. У межах цього вікна старі вкладки можуть завантажувати свої lazy chunks.

При помилці публікації перегляньте журнал Actions, `sudo nginx -t`, `sudo journalctl -u nginx`, права на каталоги та конфігурацію upstream. Перевірте HTTPS та повернення 401 JSON від /api/v1/auth/me. Для локального тесту на ізольованому Linux встановіть nginx, sudo, openssl, util-linux та iproute2. Тест запускає Nginx у власному мережевому просторі імен. Після підготовки release build виконайте з кореня репозиторію `bash deploy/check-nginx-release.sh`.
