# Розгортання OSTEN CRM Frontend на VPS

На Ubuntu 24.04 LTS Nginx видає статичні файли та передає /api/ на локальний FastAPI/Uvicorn. Node.js 24 LTS використовується локально і в GitHub Actions. Публікація frontend не потребує перезапуску Nginx, backend або PostgreSQL.

## DNS і сервер

У DNS створіть A-запис CRM на IPv4 VPS. Додавайте AAAA лише при налаштованому IPv6. Забезпечте доступність TCP 80 і 443. Налаштуйте backend за його `docs/deployment/auto.md`. Додайте домен frontend до `APPLICATION_CONFIG__ALLOWED_HOSTS`, задайте повний origin у `AUTH_TRUSTED_ORIGINS` і `FRONTEND_BASE_URL`. Увімкніть `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_HTTPONLY` і довіру до локального Nginx через `APPLICATION_CONFIG__TRUST_PROXY_HEADERS` та `APPLICATION_CONFIG__FORWARDED_ALLOW_IPS=127.0.0.1`. Цей приклад використовує бекенд, який слухає 127.0.0.1:8000 і приймає /api/v1/. Узгодьте ліміт тіла запиту з лімітом імпорту backend.

Виконайте на VPS від адміністратора. Підставте домен клієнта і за потреби обраний шлях.

```bash
domain=crm.example.com
release_root=/opt/osten-crm/frontend
sudo apt-get update
sudo apt-get install -y nginx certbot curl util-linux
sudo adduser --disabled-password --gecos '' osten-frontend
sudo install -d -o osten-frontend -g osten-frontend -m 0755 "$release_root" "$release_root/releases"
printf 'https://%s\n' "$domain" | sudo tee "$release_root/.osten-frontend-target" >/dev/null
sudo chmod 0644 "$release_root/.osten-frontend-target"
sudo install -d -m 0755 /var/www/acme
sudo install -d -o osten-frontend -g osten-frontend -m 0700 /home/osten-frontend/.ssh
```

Додайте публічну частину виділеного ключа GitHub Actions до /home/osten-frontend/.ssh/authorized_keys з префіксом `restrict`. Файл має належати osten-frontend і мати режим 0600. Обліковий запис публікації має право запису в release root. Nginx потрібен доступ на читання релізів. Підтвердьте SSH host key через консоль провайдера, наприклад командою `sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Для нестандартного порту запис known_hosts починається з `[host]:port`.

Створіть тимчасовий HTTP vhost для випуску сертифіката. Якщо цей домен уже має HTTPS, використайте його діючу конфігурацію ACME та сертифікат.

```bash
sudo tee /etc/nginx/sites-available/osten-frontend >/dev/null <<CONF
server {
    listen 80;
    listen [::]:80;
    server_name $domain;
    location ^~ /.well-known/acme-challenge/ {
        root /var/www/acme;
        try_files \$uri =404;
    }
    location / { return 404; }
}
CONF
sudo ln -s /etc/nginx/sites-available/osten-frontend /etc/nginx/sites-enabled/osten-frontend
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/acme -d "$domain"
```

Передайте адміністратору файли deploy/nginx.conf і deploy/nginx-headers.conf. У каталозі з цими файлами на VPS виконайте:

```bash
backend_upstream=127.0.0.1:8000
api_upload_limit=12m
sudo install -m 0644 nginx-headers.conf /etc/nginx/snippets/osten-frontend-headers.conf
sed -e "s|__DOMAIN__|$domain|g" \
    -e "s|__RELEASE_ROOT__|$release_root|g" \
    -e "s|__BACKEND_UPSTREAM__|$backend_upstream|g" \
    -e "s|__API_UPLOAD_LIMIT__|$api_upload_limit|g" nginx.conf |
  sudo tee /etc/nginx/sites-available/osten-frontend >/dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo install -d /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nnginx -t && systemctl reload nginx\n' |
  sudo tee /etc/letsencrypt/renewal-hooks/deploy/reload-nginx >/dev/null
sudo chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/reload-nginx
sudo certbot renew --dry-run
```

## GitHub клієнта

Створіть приватний репозиторій та перенесіть код і lockfile. Збережіть main, development і правила для feature/*, fix/*. У Settings → Environments створіть `frontend-production` і дозвольте розгортання тільки з `main`. У правилах main вимагайте проходження завдання CI перед merge. Після міграції налаштуйте production Environment лише в репозиторії клієнта.

| Variable | Приклад |
|---|---|
| FRONTEND_SSH_HOST | crm.example.com |
| FRONTEND_SSH_PORT | 22 |
| FRONTEND_SSH_USER | osten-frontend |
| FRONTEND_RELEASE_ROOT | /opt/osten-crm/frontend |
| FRONTEND_SITE_ORIGIN | https://crm.example.com |
| FRONTEND_API_URL | /api/v1 |

| Secret | Значення |
|---|---|
| FRONTEND_SSH_PRIVATE_KEY | Приватний ключ виділеного користувача публікації |
| FRONTEND_SSH_KNOWN_HOSTS | Заздалегідь перевірений SSH host key |

Усі VITE_* входять у клієнтську збірку. Параметр VITE_API_PROXY_TARGET потрібен локальному Vite. Production використовує same-origin API і не потребує окремого CORS origin для frontend.

## Публікація і відновлення

У GitHub Actions → Frontend Deploy → Run workflow виберіть main, операцію publish і введіть повний SHA коміту з main. Push у main автоматично запускає публікацію. CI збирає один артефакт для відповідного SHA після lint, типізації API, контрактних і бізнес-тестів. Цей самий каталог передається по SSH. Окрема CI-перевірка запускається на development і PR до main.

Публікація перевіряє canonical release root, маркер з HTTPS origin, manifest, release ID, публічну доступність entry assets і відсутність конкурентної публікації. Після атомарної заміни current перевіряються HTTPS, HTML маршрутів, MIME, точний release ID, 404 для відсутнього JS і анонімний 401 від API. У разі помилки попереднє посилання відновлюється. При першій невдалій спробі active symlink буде відсутній до успішної публікації. Допоміжні файли релізу можна перевірити на VPS:

```bash
cd /opt/osten-crm/frontend
readlink current
readlink previous
cat current/release.txt
(cd current && sha256sum --strict -c SHA256SUMS)
curl -fsS https://crm.example.com/release.txt
```

Для ручного rollback запустіть той самий workflow на main з операцією rollback і наявним release ID (SHA-run_id-run_attempt). Workflow перевірить збережений manifest і повторить HTTPS smoke tests. Nginx видає index.html та release.txt з no-store. Версійні assets кешуються рік як immutable. На диску залишаються п’ять найновіших каталогів, поточний і попередній релізи та каталоги молодші за сім діб. У межах цього вікна старі вкладки можуть завантажувати свої lazy chunks.

Для першої авторизації створіть запрошення власника командою `deployment.bootstrap_owner` із розділу «Bootstrap першого власника» у backend `docs/deployment/auto.md`. В ізольованій базі перевірте прийняття запрошення, перший вхід, порожні списки й Dashboard, а потім вихід. Схема smoke tests у GitHub використовує анонімний API запит.

При помилці публікації перегляньте журнал Actions, `sudo nginx -t`, `sudo journalctl -u nginx`, права на каталоги та конфігурацію upstream. Перевірте HTTPS та повернення 401 JSON від /api/v1/auth/me. Для локального тесту на ізольованому Linux встановіть nginx, sudo і openssl. Після підготовки release build і звільнення локальних портів 80/443 виконайте з кореня репозиторію `bash deploy/check-nginx-release.sh`.
