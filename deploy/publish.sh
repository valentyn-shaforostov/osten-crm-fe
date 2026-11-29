#!/usr/bin/env bash
set -euo pipefail
umask 022

fail() { echo "$*" >&2; exit 1; }

root=${1:?Document Root required}
origin=${2:?HTTPS origin required}
operation=${3:?Operation required}
release=${4:?Release ID required}
archive_size=${5:-}
[[ $origin =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]+$ ]] || fail "Invalid HTTPS origin"
[[ $release =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] || fail "Invalid release ID"
[[ -z $archive_size || $archive_size =~ ^[1-9][0-9]*$ ]] || fail "Invalid archive size"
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
    if [[ -n $archive_size ]]; then
      # Leave the rest of stdin available for the runner's activation decision.
      head -c "$archive_size" | tar --no-same-owner -xf - -C "$stage/build"
    else
      tar --no-same-owner -xf - -C "$stage/build"
    fi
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
  local path=$1 expected=$2 timeout=${3:-15} label=${1%%\?*} response expected_type
  response=$(curl --silent --show-error --connect-timeout 5 --max-time "$timeout" \
    --header 'Cache-Control: no-cache' --compressed \
    --output "$stage/response" --write-out '%{http_code} %{content_type}' "$origin$path") || {
      echo "HTTPS request failed for $label" >&2
      return 1
    }
  if [[ $response != "200 "* ]]; then
    echo "HTTPS verification failed for $label (HTTP ${response%% *})" >&2
    [[ $response == "404 "* ]] && return 44
    return 1
  fi
  if ! cmp -s "$stage/response" "$expected"; then
    echo "HTTPS response body differs for $label" >&2
    return 1
  fi
  case "$expected" in
    *.js) expected_type='(text|application)/(x-)?javascript' ;;
    *.css) expected_type='text/css' ;;
    *) expected_type='text/html' ;;
  esac
  if [[ ! $response =~ ^200\ $expected_type([[:space:]]|\;|$) ]]; then
    echo "Unexpected Content-Type for $label" >&2
    return 1
  fi
}

verify_route() {
  local route=$1 deadline=$2 fresh=${3:-false}
  local attempt=1 timeout remaining path status delay
  while true; do
    timeout=15
    if (( deadline > 0 )); then
      remaining=$((deadline - SECONDS))
      (( remaining > 0 )) || fail "SPA readiness timed out after 60 seconds at $route"
      if (( remaining < timeout )); then timeout=$remaining; fi
      echo "SPA readiness: $route, attempt $attempt (${remaining}s remaining)"
    fi
    path=$route
    if [[ $fresh == true ]]; then
      path="$route?osten_readiness=$release-$attempt"
    fi
    if fetch "$path" index.html "$timeout"; then
      return 0
    else
      status=$?
    fi
    (( status == 44 )) || return "$status"
    if (( deadline > 0 )); then
      # LiteSpeed can briefly return 404 after .htaccess is first created.
      remaining=$((deadline - SECONDS))
      (( remaining > 0 )) || fail "SPA readiness timed out after 60 seconds at $route"
      delay=3
      if (( remaining < delay )); then delay=$remaining; fi
      sleep "$delay"
    else
      (( attempt < 6 )) || return "$status"
      sleep 1
    fi
    attempt=$((attempt + 1))
  done
}

# Verify referenced entry JS/CSS through the public vhost before changing index.html.
entries=$(sed -nE 's@.*(src|href)="(/__osten_releases/[^"]+/assets/[^"]+)".*@\2@p' "$target/index.html")
[[ -n $entries ]] || fail "No release assets referenced"
while IFS= read -r entry; do
  [[ $entry == "/$target/assets/"* ]] || fail "Unexpected release asset URL"
  fetch "$entry" "${entry#/}"
done <<< "$entries"

if [[ -n $archive_size ]]; then
  printf 'osten-ready\n'
  IFS= read -r -t 30 decision || fail "No activation approval from runner"
  case "$decision" in
    activate) ;;
    superseded) exit 0 ;;
    *) fail "Invalid activation approval" ;;
  esac
fi

deadline=0
if [[ $operation == publish && ! -e .htaccess ]]; then
  ln -- "$stage/apache.conf" .htaccess
  installed_htaccess=true
  deadline=$((SECONDS + 60))
fi

cp -p -- "$target/index.html" "$stage/new.html"
switched=true
mv -fT -- "$stage/new.html" index.html

if [[ $installed_htaccess == true ]]; then
  verify_route /settings/security "$deadline" true
  verify_route /reports/time "$deadline" true
fi
for route in / /settings/security /login /forgot-password /reset-password /accept-invitation; do
  verify_route "$route" "$deadline"
done
echo "$operation verified over HTTPS for $release"
