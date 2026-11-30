#!/usr/bin/env bash
# Prints the next versionCode to use for a new release: one higher than
# whatever is already on the given track (or 1 if none). Needed before
# building the AAB, since versionCode is baked in at build time - unlike
# the iOS build number, which fastlane can bump after the archive exists.
#
# Required env vars: GOOGLE_PLAY_CLIENT_ID, GOOGLE_PLAY_CLIENT_SECRET,
#   GOOGLE_PLAY_REFRESH_TOKEN, GOOGLE_PLAY_QUOTA_PROJECT, PACKAGE_NAME, TRACK
set -euo pipefail

PACKAGE_NAME="${PACKAGE_NAME:?PACKAGE_NAME not set}"
TRACK="${TRACK:-internal}"

ACCESS_TOKEN=$(curl -s -X POST "https://oauth2.googleapis.com/token" \
  -d "client_id=${GOOGLE_PLAY_CLIENT_ID}" \
  -d "client_secret=${GOOGLE_PLAY_CLIENT_SECRET}" \
  -d "refresh_token=${GOOGLE_PLAY_REFRESH_TOKEN}" \
  -d "grant_type=refresh_token" | jq -r '.access_token')

if [ -z "$ACCESS_TOKEN" ] || [ "$ACCESS_TOKEN" = "null" ]; then
  echo "Failed to obtain an access token" >&2
  exit 1
fi

AUTH_HEADER="Authorization: Bearer ${ACCESS_TOKEN}"
# This "authorized_user" credential type requires a quota project on
# every androidpublisher.googleapis.com call or it 403s with
# SERVICE_DISABLED/"requires a quota project" - a service account key
# wouldn't need this, but a personal-account refresh token does.
QUOTA_HEADER="x-goog-user-project: ${GOOGLE_PLAY_QUOTA_PROJECT}"
BASE="https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE_NAME}"

EDIT_ID=$(curl -s -X POST "${BASE}/edits" -H "$AUTH_HEADER" -H "$QUOTA_HEADER" -H "Content-Type: application/json" -d '{}' | jq -r '.id')

# Check every track, not just the target one - a version already released
# to production/beta/alpha still blocks reusing its versionCode anywhere.
LATEST=0
for t in internal alpha beta production; do
  MAX=$(curl -s "${BASE}/edits/${EDIT_ID}/tracks/${t}" -H "$AUTH_HEADER" -H "$QUOTA_HEADER" \
    | jq -r '[.releases[]?.versionCodes[]? | tonumber] | max // 0')
  if [ "$MAX" -gt "$LATEST" ]; then LATEST=$MAX; fi
done

# Discard this scratch edit rather than committing it - it made no changes.
curl -s -X DELETE "${BASE}/edits/${EDIT_ID}" -H "$AUTH_HEADER" -H "$QUOTA_HEADER" > /dev/null

NEXT=$((LATEST + 1))
echo "Latest versionCode across all tracks: $LATEST -> next: $NEXT" >&2
echo "version_code=${NEXT}" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "$NEXT"
