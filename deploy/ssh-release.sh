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
remote_operation=$operation
archive_size=
if [[ $operation == auto-publish ]]; then
  : "${GH_TOKEN:?}" "${GITHUB_REPOSITORY:?}" "${GITHUB_SHA:?}"
  [[ $release == "$GITHUB_SHA-"* ]] || { echo "Release does not match push SHA" >&2; exit 1; }
  transfer=$(mktemp -d)
  trap 'rm -rf -- "$transfer"' EXIT
  archive="$transfer/artefact.tar"
  tar -C "${3:?Build directory required}" -cf "$archive" .
  archive_size=$(wc -c < "$archive")
  archive_size=${archive_size//[[:space:]]/}
  remote_operation=publish
fi

remote="bash -c $(quote "$script") bash $(quote "$DOCUMENT_ROOT") $(quote "$SITE_ORIGIN") $(quote "$remote_operation") $(quote "$release") $(quote "$archive_size")"
connection=(env -u GH_TOKEN ssh -F /dev/null -i "$FRONTEND_SSH_IDENTITY" -o IdentitiesOnly=yes -o BatchMode=yes
  -o StrictHostKeyChecking=yes -o GlobalKnownHostsFile=/dev/null
  -o "UserKnownHostsFile=$FRONTEND_KNOWN_HOSTS" -o ConnectTimeout=15 -p "$SSH_PORT" "$SSH_USER@$SSH_HOST" "$remote")
case "$operation" in
  publish) tar -C "${3:?Build directory required}" -cf - . | "${connection[@]}" ;;
  rollback) "${connection[@]}" </dev/null ;;
  auto-publish)
    mkfifo "$transfer/input" "$transfer/output"
    "${connection[@]}" <"$transfer/input" >"$transfer/output" &
    transfer_pid=$!
    exec 7>"$transfer/input" 8<"$transfer/output"
    timeout 90s cat "$archive" >&7
    if ! IFS= read -r -t 90 ready <&8 || [[ $ready != osten-ready ]]; then
      echo "SSH did not confirm staged release" >&2
      exit 1
    fi

    # Check the live branch on the runner after upload and asset verification.
    latest_sha=$(timeout 15s gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/development" --jq .object.sha)
    [[ $latest_sha =~ ^[a-f0-9]{40}$ ]] || { echo "Could not verify development HEAD" >&2; exit 1; }
    decision=activate
    if [[ $latest_sha != "$GITHUB_SHA" ]]; then
      echo "Skipping superseded SHA $GITHUB_SHA; development is $latest_sha"
      decision=superseded
    fi
    printf '%s\n' "$decision" >&7
    exec 7>&-
    cat <&8
    wait "$transfer_pid"
    if [[ $decision == superseded ]]; then exit 78; fi
    ;;
  *) exit 1 ;;
esac
