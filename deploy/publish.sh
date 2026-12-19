#!/usr/bin/env bash
set -euo pipefail
umask 022

fail() { echo "$*" >&2; exit 1; }

root=${1:?release root required}
origin=${2:?HTTPS origin required}
operation=${3:?Operation required}
release=${4:?Release ID required}
archive_size=${5:-}
[[ $origin =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]+$ ]] || fail "Invalid HTTPS origin"
[[ $release =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] || fail "Invalid release ID"
[[ -z $archive_size || $archive_size =~ ^[1-9][0-9]*$ ]] || fail "Invalid archive size"
[[ $root =~ ^/[a-zA-Z0-9_./-]+$ && $root != / && $(cd -- "$root" && pwd -P) == "$root" ]] || fail "Expected canonical release root"
cd -- "$root"
marker=.osten-frontend-target
[[ -f $marker && ! -L $marker ]] || fail "Missing frontend target marker"
[[ $(cat "$marker") == "$origin" ]] || fail "Frontend target marker mismatch"

exec 9<"$marker"
flock -n -x 9 || fail "Frontend publication is already running"

releases=releases
[[ ! -L $releases ]] || fail "Release directory is a symlink"
mkdir -p -- "$releases"
stage=$(mktemp -d "$releases/.stage.XXXXXXXX")
switched=false
previous=

cleanup() {
  local status=$?
  trap - EXIT
  if [[ $status != 0 && $switched == true ]]; then
    if [[ -n $previous ]]; then
      ln -s -- "$previous" "$stage/restore"
      mv -fT -- "$stage/restore" current
    else
      rm -- current
    fi
    echo "Frontend activation reverted" >&2
  fi
  rm -rf -- "$stage"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

if [[ -e current || -L current ]]; then
  previous=$(readlink current) || fail "Current must be a symlink"
  [[ $previous =~ ^releases/[a-f0-9]{40}-[0-9]+-[0-9]+$ && -d $previous && ! -L $previous ]] ||
    fail "Invalid current release"
fi

verify_payload() (
  cd -- "$1"
  [[ -s index.html && -s SHA256SUMS && -d assets && $(cat release.txt) == "$release" ]] || exit 1
  test -z "$(find . ! -type d ! -type f -print)" || exit 1
  awk '$0 !~ /^[a-f0-9]{64}  (index\.html|release\.txt|assets\/[A-Za-z0-9_.-]+)$/ {exit 1}' SHA256SUMS || exit 1
  find . -type f ! -path './SHA256SUMS' -printf '%P\n' | sort > "$root/$stage/files" || exit 1
  cut -c67- SHA256SUMS | sort | cmp - "$root/$stage/files" || exit 1
  sha256sum --strict --check --status SHA256SUMS
)

target="$releases/$release"
case "$operation" in
  publish)
    [[ ! -e $target && ! -L $target ]] || fail "Release ID already exists"
    mkdir "$stage/build"
    if [[ -n $archive_size ]]; then
      head -c "$archive_size" | tar --no-same-owner --no-same-permissions -xf - -C "$stage/build"
    else
      tar --no-same-owner --no-same-permissions -xf - -C "$stage/build"
    fi
    verify_payload "$stage/build" || fail "Release integrity verification failed"
    mv -T -- "$stage/build" "$target"
    ;;
  rollback)
    [[ -d $target && ! -L $target ]] && verify_payload "$target" || fail "Stored release integrity verification failed"
    ;;
  *) fail "Unknown operation" ;;
esac

fetch() {
  local path=$1 expected=$2 label=${1%%\?*} response expected_type
  response=$(curl --silent --show-error --connect-timeout 5 --max-time 15 \
    --header 'Cache-Control: no-cache' --compressed \
    --output "$stage/response" --write-out '%{http_code} %{content_type}' "$origin$path") || {
      echo "HTTPS request failed for $label" >&2
      return 1
    }
  if [[ $response != "200 "* ]]; then
    echo "HTTPS verification failed for $label (HTTP ${response%% *})" >&2
    return 1
  fi
  if ! cmp -s "$stage/response" "$expected"; then
    echo "HTTPS response body differs for $label" >&2
    return 1
  fi
  case "$expected" in
    *.js) expected_type='(text|application)/(x-)?javascript' ;;
    *.txt) expected_type='text/plain' ;;
    *.woff2) expected_type='font/woff2' ;;
    *.css) expected_type='text/css' ;;
    *) expected_type='text/html' ;;
  esac
  if [[ ! $response =~ ^200\ $expected_type([[:space:]]|\;|$) ]]; then
    echo "Unexpected Content-Type for $label" >&2
    return 1
  fi
}

# Verify HTML entry assets through the public vhost before activating the release.
entries=$(sed -nE 's@.*(src|href)="(/releases/[^"]+/assets/[^"]+)".*@\2@p' "$target/index.html")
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

if [[ -n $previous && $previous != "$target" ]]; then
  ln -s -- "$previous" "$stage/previous"
fi
ln -s -- "$target" "$stage/next"
switched=true
mv -fT -- "$stage/next" current

for route in / /settings/security /login /forgot-password /reset-password /accept-invitation; do
  fetch "$route?release=$release" "$target/index.html"
done
fetch "/release.txt?release=$release" "$target/release.txt"
api=$(curl -sS --max-time 15 -H "Origin: $origin" -D "$stage/api-headers" -o "$stage/api" -w '%{http_code} %{content_type}' "$origin/api/v1/auth/me")
[[ $api =~ ^401\ application/json([[:space:]]|\;|$) ]] || fail "Unexpected unauthenticated API response: $api"
cors=$(awk 'tolower($1) == "access-control-allow-origin:" { sub(/\r$/, "", $2); print $2 }' "$stage/api-headers")
[[ -z $cors || $cors == "$origin" ]] || fail "Unexpected API CORS origin"
missing=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "$origin/$target/assets/missing-smoke.js")
[[ $missing == 404 ]] || fail "Missing release asset did not return 404"

touch -- "$target"
if [[ -L $stage/previous ]]; then
  touch -- "$previous"
  mv -fT -- "$stage/previous" previous
fi
switched=false
# Keep the five most recent releases plus those active or published within seven days.
count=0
while IFS= read -r candidate; do
  [[ $candidate =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] || continue
  count=$((count + 1))
  old="$releases/$candidate"
  if (( count > 5 )) && [[ $old != "$target" && $old != "$previous" &&
      $old != "$(readlink previous || true)" && -n $(find "$old" -maxdepth 0 -mtime +7 -print) ]]; then
    rm -rf -- "$old" || echo "Could not prune $old" >&2
  fi
done < <(find "$releases" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -nr | cut -d' ' -f2)
echo "$operation verified over HTTPS for $release"
