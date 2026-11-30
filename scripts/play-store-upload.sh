#!/usr/bin/env bash
# Uploads an already-built, already-signed .aab (with its final
# versionCode already baked in via play-next-version-code.sh) to the
# given Play Store track via the Android Publisher REST API,
# authenticated with a personal Google account's long-lived
# "authorized_user" credentials (refresh_token + client_id + client_secret)
# rather than a service account - the account already has Play Console
# collaborator access to this app, granted directly by the client.
#
# Required env vars:
#   GOOGLE_PLAY_CLIENT_ID, GOOGLE_PLAY_CLIENT_SECRET, GOOGLE_PLAY_REFRESH_TOKEN
#   GOOGLE_PLAY_QUOTA_PROJECT, PACKAGE_NAME (io.umovingu), AAB_PATH, TRACK
set -euo pipefail

PACKAGE_NAME="${PACKAGE_NAME:?PACKAGE_NAME not set}"
AAB_PATH="${AAB_PATH:?AAB_PATH not set}"
TRACK="${TRACK:-internal}"

echo "Refreshing access token..."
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

echo "Creating edit..."
EDIT_ID=$(curl -s -X POST "${BASE}/edits" -H "$AUTH_HEADER" -H "$QUOTA_HEADER" -H "Content-Type: application/json" -d '{}' | jq -r '.id')
if [ -z "$EDIT_ID" ] || [ "$EDIT_ID" = "null" ]; then
  echo "Failed to create an edit" >&2
  exit 1
fi
echo "Edit: $EDIT_ID"

echo "Uploading bundle..."
UPLOAD_RESPONSE=$(curl -s -X POST \
  "https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${PACKAGE_NAME}/edits/${EDIT_ID}/bundles?uploadType=media" \
  -H "$AUTH_HEADER" -H "$QUOTA_HEADER" -H "Content-Type: application/octet-stream" --data-binary "@${AAB_PATH}")
UPLOADED_VERSION_CODE=$(echo "$UPLOAD_RESPONSE" | jq -r '.versionCode')
if [ -z "$UPLOADED_VERSION_CODE" ] || [ "$UPLOADED_VERSION_CODE" = "null" ]; then
  echo "Bundle upload failed: $UPLOAD_RESPONSE" >&2
  exit 1
fi
echo "Uploaded as versionCode $UPLOADED_VERSION_CODE"

echo "Assigning versionCode $UPLOADED_VERSION_CODE to track '$TRACK'..."
TRACK_RESPONSE=$(curl -s -X PUT "${BASE}/edits/${EDIT_ID}/tracks/${TRACK}" \
  -H "$AUTH_HEADER" -H "$QUOTA_HEADER" -H "Content-Type: application/json" \
  -d "{\"releases\":[{\"versionCodes\":[\"${UPLOADED_VERSION_CODE}\"],\"status\":\"completed\"}]}")
if echo "$TRACK_RESPONSE" | jq -e '.error' > /dev/null 2>&1; then
  echo "Failed to assign track: $TRACK_RESPONSE" >&2
  exit 1
fi

echo "Committing edit..."
COMMIT_RESPONSE=$(curl -s -X POST "${BASE}/edits/${EDIT_ID}:commit" -H "$AUTH_HEADER" -H "$QUOTA_HEADER")
if echo "$COMMIT_RESPONSE" | jq -e '.error' > /dev/null 2>&1; then
  echo "Commit failed: $COMMIT_RESPONSE" >&2
  exit 1
fi

echo "Done - versionCode $UPLOADED_VERSION_CODE is now on the $TRACK track."
