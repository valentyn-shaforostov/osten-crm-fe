#!/usr/bin/env bash
# Run on Linux with Nginx, sudo, OpenSSL, util-linux and iproute2 installed.
set -euo pipefail

# Keep the production HTTP/HTTPS ports inside a private network namespace.
if [[ ${1:-} != --isolated ]]; then
  exec sudo unshare --net bash -c '
    set -e
    ip link set lo up
    me=$1
    shift
    exec sudo -u "$me" -- bash "$@"
  ' bash "$(id -un)" "$(realpath "$0")" --isolated "$@"
fi
shift
build=$(realpath "${1:-dist}")
release=$(cat "$build/release.txt")
root=$(mktemp -d /tmp/osten-nginx.XXXXXXXX)
cleanup() {
  sudo nginx -p "$root" -c "$root/nginx.conf" -s stop 2>/dev/null || true
  rm -rf -- "$root"
}
trap cleanup EXIT
chmod 755 "$root"
mkdir "$root/site"
echo https://localhost > "$root/site/.osten-frontend-target"

openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost \
  -addext subjectAltName=DNS:localhost -out "$root/cert.pem" -keyout "$root/key.pem" 2>/dev/null
export CURL_CA_BUNDLE="$root/cert.pem"

sed -e 's/__DOMAIN__/localhost/g' -e "s|__RELEASE_ROOT__|$root/site|g" \
  -e 's/__BACKEND_UPSTREAM__/127.0.0.1:18080/g' -e 's/__API_UPLOAD_LIMIT__/20m/g' \
  -e "s|/etc/letsencrypt/live/localhost/fullchain.pem|$root/cert.pem|" \
  -e "s|/etc/letsencrypt/live/localhost/privkey.pem|$root/key.pem|" \
  -e "s|/etc/nginx/snippets/osten-frontend-headers.conf|$PWD/deploy/nginx-headers.conf|g" \
  deploy/nginx.conf > "$root/site.conf"
cat > "$root/nginx.conf" <<CONF
pid $root/nginx.pid;
error_log $root/error.log;
events {}
http {
  access_log off;
  include $root/site.conf;
  server {
    listen 127.0.0.1:18080;
    location = /api/v1/auth/me {
      default_type application/json;
      if (-f $root/fail-api) { return 503 '{}'; }
      return 401 '{}';
    }
  }
}
CONF
sudo nginx -t -p "$root" -c "$root/nginx.conf"
sudo nginx -p "$root" -c "$root/nginx.conf"

publish() {
  tar -C "$1" -cf - . | bash deploy/publish.sh "$root/site" https://localhost publish "$2"
}

publish "$build" "$release"
cp -R "$build" "$root/corrupt"
sed -i "s/$release/${release}1/g" "$root/corrupt/index.html" "$root/corrupt/release.txt"
(
  cd "$root/corrupt"
  sha256sum index.html release.txt assets/* > SHA256SUMS
)
printf 'corrupt' >> "$root/corrupt/index.html"
if publish "$root/corrupt" "${release}1"; then
  echo "Corrupt package should fail verification" >&2
  exit 1
fi
[[ $(curl -fsS https://localhost/release.txt) == "$release" ]]

old_lazy=$(find "$build/assets" -name 'ReportsPage-*.js' -printf '%f\n')
curl -fsS -D "$root/headers" -o /dev/null "https://localhost/releases/$release/assets/$old_lazy"
grep -qi '^Cache-Control:.*immutable' "$root/headers"
curl -fsS -D "$root/headers" -o /dev/null https://localhost/login
grep -qi '^Cache-Control: no-store' "$root/headers"
[[ $(curl -sS -o /dev/null -w '%{http_code}' http://localhost/login) == 308 ]]

second="$release"0
cp -R "$build" "$root/second"
sed -i "s/$release/$second/g" "$root/second/index.html"
echo "$second" > "$root/second/release.txt"
(
  cd "$root/second"
  sha256sum index.html release.txt assets/* > SHA256SUMS
)
touch "$root/fail-api"
if publish "$root/second" "$second"; then
  echo "Fault injection should fail after activation" >&2
  exit 1
fi
[[ $(curl -fsS https://localhost/release.txt) == "$release" ]]
rm "$root/fail-api"
bash deploy/publish.sh "$root/site" https://localhost rollback "$second"
[[ $(curl -fsS https://localhost/release.txt) == "$second" ]]
curl -fsS "https://localhost/releases/$release/assets/$old_lazy" -o /dev/null
bash deploy/publish.sh "$root/site" https://localhost rollback "$release"
[[ $(curl -fsS https://localhost/release.txt) == "$release" ]]
