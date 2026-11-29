#!/usr/bin/env bash
set -euo pipefail
umask 022

fail() { echo "$*" >&2; exit 1; }

root=${1:?Document Root required}
origin=${2:?HTTPS origin required}
operation=${3:?Operation required}
release=${4:?Release ID required}
[[ $origin =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]+$ ]] || fail "Invalid HTTPS origin"
[[ $release =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] || fail "Invalid release ID"
[[ $root == /* && $root != / && $(cd -- "$root" && pwd -P) == "$root" ]] || fail "Expected canonical Document Root"
cd -- "$root"
marker=.osten-frontend-target
[[ -f $marker && ! -L $marker ]] || fail "Missing frontend target marker"
[[ $(cat "$marker") == "$origin" ]] || fail "Frontend target marker mismatch"

exec 9<"$marker"
flock -n -x 9 || fail "Frontend publication is already running"

releases=__osten_releases
[[ ! -L $releases ]] || fail "Release directory is a symlink"
mkdir -p -- "$releases"
stage=$(mktemp -d "$releases/.stage.XXXXXXXX")
switched=false
had_index=false
installed_htaccess=false

cleanup() {
  local status=$?
  trap - EXIT
  if [[ $status != 0 && $switched == true ]]; then
    if [[ $had_index == true ]]; then
      mv -fT -- "$stage/previous.html" index.html || {
        echo "Automatic rollback failed. Previous index is in $stage/previous.html" >&2
        exit 1
      }
    else
      rm -- index.html || exit 1
    fi
    echo "Previous index restored" >&2
  fi
  if [[ $status != 0 && $installed_htaccess == true ]]; then
    rm -- .htaccess || exit 1
  fi
  rm -rf -- "$stage"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

[[ ! -L index.html && ! -d index.html && ! -L .htaccess && ! -d .htaccess ]] || fail "Managed files must not be symlinks"
if [[ -e index.html ]]; then
  current=$(sed -nE 's@.*"/__osten_releases/([a-f0-9]{40}-[0-9]+-[0-9]+)/assets/[^"]+".*@\1@p' index.html | sort -u)
  [[ $current =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] &&
    cmp -s index.html "$releases/$current/index.html" ||
    fail "Existing index.html is not a managed frontend release"
  cp -p -- index.html "$stage/previous.html"
  had_index=true
fi

target="$releases/$release"
case "$operation" in
  publish)
    [[ ! -e $target && ! -L $target ]] || fail "Release ID already exists"
    mkdir "$stage/build"
    tar --no-same-owner -xf - -C "$stage/build"
    [[ -s $stage/build/index.html && -s $stage/build/.htaccess ]] || fail "Incomplete release"
    if [[ -e .htaccess ]]; then
      cmp -s .htaccess "$stage/build/.htaccess" || fail "Existing .htaccess differs from the deployment template"
    fi
    mv -- "$stage/build/.htaccess" "$stage/apache.conf"
    mv -T -- "$stage/build" "$target"
    ;;
  rollback)
    [[ -f .htaccess && -d $target && ! -L $target && -s $target/index.html ]] ||
      fail "Stored release or Apache configuration is missing"
    ;;
  *) fail "Unknown operation" ;;
esac

fetch() {
  local path=$1 expected=$2 max_attempts=${3:-1} url="${origin}$1" response expected_type attempt
  for (( attempt = 1; attempt <= max_attempts; attempt++ )); do
    response=$(curl --silent --show-error --connect-timeout 5 --max-time 15 \
      --header 'Cache-Control: no-cache' --compressed \
      --output "$stage/response" --write-out '%{http_code} %{content_type}' "$url") ||
      fail "HTTPS request failed for $path"
    # LiteSpeed can briefly return 404 after .htaccess is first created.
    if [[ $response != "404 "* || $attempt == "$max_attempts" ]]; then
      break
    fi
    sleep 1
  done
  [[ $response == "200 "* ]] ||
    fail "HTTPS verification failed for $path (HTTP ${response%% *})"
  cmp -s "$stage/response" "$expected" ||
    fail "HTTPS response body differs for $path"
  case "$expected" in
    *.js) expected_type='(text|application)/(x-)?javascript' ;;
    *.css) expected_type='text/css' ;;
    *) expected_type='text/html' ;;
  esac
  [[ $response =~ ^200\ $expected_type([[:space:]]|\;|$) ]] ||
    fail "Unexpected Content-Type for $path"
}

# Verify referenced entry JS/CSS through the public vhost before changing index.html.
entries=$(sed -nE 's@.*(src|href)="(/__osten_releases/[^"]+/assets/[^"]+)".*@\2@p' "$target/index.html")
[[ -n $entries ]] || fail "No release assets referenced"
while IFS= read -r entry; do
  [[ $entry == "/$target/assets/"* ]] || fail "Unexpected release asset URL"
  fetch "$entry" "${entry#/}"
done <<< "$entries"

if [[ $operation == publish && ! -e .htaccess ]]; then
  ln -- "$stage/apache.conf" .htaccess
  installed_htaccess=true
fi

cp -p -- "$target/index.html" "$stage/new.html"
switched=true
mv -fT -- "$stage/new.html" index.html

for route in / /settings/security /login /forgot-password /reset-password /accept-invitation; do
  fetch "$route" index.html 6
done
echo "$operation verified over HTTPS for $release"
