#!/usr/bin/env bash
set -euo pipefail
umask 077

root=/home2/skarbny1/crm.skarbnytsia-rozvah.store
host=crm.skarbnytsia-rozvah.store
origin="https://$host"
hosting_ip=45.94.158.225

die() { printf '%s\n' "$*" >&2; exit 1; }
[[ $(id -un) == skarbny1 ]] || die 'Expected SSH user skarbny1'
cd -- "$root"
[[ $(pwd -P) == "$root" ]] || die 'Unexpected physical Document Root'
[[ -f .osten-frontend-target && ! -L .osten-frontend-target ]] || die 'Missing target marker'
[[ $(cat .osten-frontend-target) == "$origin" ]] || die 'Target marker mismatch'
exec 9<.osten-frontend-target
flock -n -x 9 || die 'Frontend deployment is running'
for fixed in .htaccess index.html; do
  [[ ! -e $fixed && ! -L $fixed ]] || die "Expected $fixed to be absent after rollback"
done

work=$(mktemp -d /home2/skarbny1/.osten-rewrite-test.XXXXXXXX)
probe_dir=
leaf=
cleanup() {
  local status=$?
  trap - EXIT
  if [[ -e $work/apache.conf && ! -L .htaccess && .htaccess -ef $work/apache.conf ]]; then
    rm -- .htaccess || { printf 'Cleanup failed. Inspect .htaccess and %s\n' "$work" >&2; exit 1; }
  fi
  if [[ -n $probe_dir ]]; then
    rm -f -- "$probe_dir/$leaf"
    rmdir -- "$probe_dir" || status=1
  fi
  rm -f -- "$work/"{apache.conf,headers,body}
  rmdir -- "$work" || status=1
  printf 'Temporary probe cleanup complete (exit=%s)\n' "$status"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' HUP TERM

nonce=$(openssl rand -hex 12)
gate=$(openssl rand -hex 16)
probe_dir=$(mktemp -d "$root/osten-check-$nonce.XXXXXXXX")
prefix=${probe_dir##*/}
leaf="body-$nonce.txt"
chmod 755 "$probe_dir"
printf 'OSTEN rewrite check %s\n' "$nonce" > "$probe_dir/$leaf"
chmod 644 "$probe_dir/$leaf"

probe() {
  local label=$1 uri=$2 mode=$3 request_gate=${4:-$gate}
  local result code marker body redirect cache
  local -a route_options=()
  if [[ $mode == pinned ]]; then
    route_options=(--noproxy '*' --resolve "$host:443:$hosting_ip")
  elif [[ $mode == fresh ]]; then
    uri="$uri?osten_probe=$(openssl rand -hex 8)"
  fi

  if ! result=$(curl -sS --compressed --max-time 5 --connect-timeout 3 \
      -H "X-Osten-Probe: $request_gate" -H 'Cache-Control: no-cache, no-store' \
      -D "$work/headers" -o "$work/body" -w '%{http_code} %{remote_ip}' \
      "${route_options[@]}" "$origin$uri"); then
    printf '%-19s %-7s transport-error\n' "$label" "$mode"
    return 0
  fi

  code=${result%% *}
  marker=no
  body=no
  redirect=no
  if awk 'tolower($1) == "x-osten-probe-config:" { sub(/\r$/, "", $2); if ($2 == "active") found=1 } END { exit !found }' "$work/headers"; then marker=yes; fi
  if cmp -s "$probe_dir/$leaf" "$work/body"; then body=yes; fi
  if [[ $code == 307 ]] && awk -v expected="$origin/$prefix/$leaf" -v relative="/$prefix/$leaf" '
      tolower($1) == "location:" {
        sub(/\r$/, "", $2); sub(/\?.*$/, "", $2)
        if ($2 == expected || $2 == relative) found=1
      }
      END { exit !found }
    ' "$work/headers"; then redirect=yes; fi
  cache=$(awk 'tolower($0) ~ /^(age:|via:|x-cache:|x-litespeed-cache:|server:)/ {
    sub(/\r$/, ""); printf "%s%s", separator, $0; separator=" | "
  }' "$work/headers")
  printf '%-19s %-7s %-24s config=%s body=%s redirect=%s %s\n' \
    "$label" "$mode" "$result" "$marker" "$body" "$redirect" "$cache"
}

printf 'UTC start: %s\n' "$(date -u +%FT%TZ)"
probe static-before "/$prefix/$leaf" dns
probe static-before "/$prefix/$leaf" pinned

# Apply the header only to this temporary static fixture.
# Rewrite rules require a random request header and do not affect ordinary traffic.
pattern=${prefix//./\\.}
cat > "$work/apache.conf" <<CONFIG
<IfModule mod_headers.c>
    <Files "$leaf">
        Header always set X-Osten-Probe-Config "active"
        Header always set Cache-Control "private, no-store"
    </Files>
</IfModule>

RewriteEngine On

RewriteCond %{HTTP:X-Osten-Probe} ^$gate$
RewriteRule ^$pattern/redirect$ /$prefix/$leaf [R=307,L]

RewriteCond %{HTTP:X-Osten-Probe} ^$gate$
RewriteRule ^$pattern/absolute$ /$prefix/$leaf [L]

RewriteCond %{HTTP:X-Osten-Probe} ^$gate$
RewriteRule ^$pattern/relative$ $prefix/$leaf [L]

RewriteCond %{HTTP:X-Osten-Probe} ^$gate$
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^settings/security$ /$prefix/$leaf [L]

RewriteCond %{HTTP:X-Osten-Probe} ^$gate-force$
RewriteRule ^settings/security$ /$prefix/$leaf [L]
CONFIG
chmod 644 "$work/apache.conf"
ln -T -- "$work/apache.conf" .htaccess

for pause in 0 5 15 30; do
  if (( pause > 0 )); then sleep "$pause"; fi
  printf '\nUTC sample: %s\n' "$(date -u +%FT%TZ)"
  probe static "/$prefix/$leaf" dns
  probe redirect "/$prefix/redirect" dns
  probe absolute "/$prefix/absolute" dns
  probe relative "/$prefix/relative" dns
  probe settings "/settings/security" dns
  probe settings-fresh "/settings/security" fresh
  probe settings-force "/settings/security" fresh "$gate-force"
done

printf '\nUTC pinned comparison: %s\n' "$(date -u +%FT%TZ)"
probe static "/$prefix/$leaf" pinned
probe redirect "/$prefix/redirect" pinned
probe absolute "/$prefix/absolute" pinned
probe settings "/settings/security" pinned
