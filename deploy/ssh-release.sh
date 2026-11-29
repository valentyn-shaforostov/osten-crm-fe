#!/usr/bin/env bash
set -euo pipefail

operation=${1:?Operation required}
release=${2:?Release ID required}
: "${SSH_HOST:?}" "${SSH_PORT:?}" "${SSH_USER:?}" "${DOCUMENT_ROOT:?}" "${SITE_ORIGIN:?}" "${FRONTEND_SSH_IDENTITY:?}" "${FRONTEND_KNOWN_HOSTS:?}"

[[ $SSH_HOST =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ && $SSH_USER =~ ^[a-zA-Z0-9_][a-zA-Z0-9_-]*$ &&
   $SSH_PORT =~ ^[0-9]{1,5}$ ]] || { echo "Invalid SSH target" >&2; exit 1; }
script=$(cat "$(dirname "$0")/publish.sh")
# Quote arguments for the login shell before starting noninteractive Bash.
quote() {
  local escaped="'\\''"
  printf "'%s'" "${1//\'/$escaped}"
}
remote="bash -c $(quote "$script") bash $(quote "$DOCUMENT_ROOT") $(quote "$SITE_ORIGIN") $(quote "$operation") $(quote "$release")"
connection=(ssh -F /dev/null -i "$FRONTEND_SSH_IDENTITY" -o IdentitiesOnly=yes -o BatchMode=yes
  -o StrictHostKeyChecking=yes -o GlobalKnownHostsFile=/dev/null
  -o "UserKnownHostsFile=$FRONTEND_KNOWN_HOSTS" -o ConnectTimeout=15 -p "$SSH_PORT" "$SSH_USER@$SSH_HOST" "$remote")
case "$operation" in
  publish) tar -C "${3:?Build directory required}" -cf - . | "${connection[@]}" ;;
  rollback) "${connection[@]}" </dev/null ;;
  *) exit 1 ;;
esac
