#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 3 ]]; then
  echo "Usage: $0 <user-pool-id> <admin-email> <temporary-or-permanent-password> [aws-region]"
  exit 1
fi

USER_POOL_ID="$1"
ADMIN_EMAIL="$2"
ADMIN_PASSWORD="$3"
AWS_REGION="${4:-${AWS_REGION:-us-east-1}}"

echo "Creating Cognito admin user ${ADMIN_EMAIL} in pool ${USER_POOL_ID} (${AWS_REGION})..."

aws cognito-idp admin-create-user \
  --region "${AWS_REGION}" \
  --user-pool-id "${USER_POOL_ID}" \
  --username "${ADMIN_EMAIL}" \
  --user-attributes Name=email,Value="${ADMIN_EMAIL}" Name=email_verified,Value=true \
  --temporary-password "${ADMIN_PASSWORD}" \
  --message-action SUPPRESS

aws cognito-idp admin-set-user-password \
  --region "${AWS_REGION}" \
  --user-pool-id "${USER_POOL_ID}" \
  --username "${ADMIN_EMAIL}" \
  --password "${ADMIN_PASSWORD}" \
  --permanent

aws cognito-idp admin-add-user-to-group \
  --region "${AWS_REGION}" \
  --user-pool-id "${USER_POOL_ID}" \
  --username "${ADMIN_EMAIL}" \
  --group-name "Admins"

echo "Admin user ${ADMIN_EMAIL} created and added to group 'Admins'."
