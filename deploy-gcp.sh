#!/usr/bin/env bash
set -euo pipefail

# Usage: ./deploy-gcp.sh <GCP_PROJECT_ID> <REGION> <CLOUDSQL_INSTANCE_NAME>
PROJECT_ID="${1:?Provide GCP Project ID}"
REGION="${2:-us-central1}"
INSTANCE_NAME="${3:-nexus-ems-pg}"
CLOUDSQL_CONN="${PROJECT_ID}:${REGION}:${INSTANCE_NAME}"

echo "Configuring gcloud project: ${PROJECT_ID}"
gcloud config set project "${PROJECT_ID}"

gcloud services enable \
  run.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com || true

gcloud artifacts repositories create nexus-ems \
  --repository-format=docker \
  --location="${REGION}" \
  --description="NexusCorp EMS containers" || true

echo "Building and deploying backend..."
gcloud builds submit ./backend \
  --tag "${REGION}-docker.pkg.dev/${PROJECT_ID}/nexus-ems/backend:latest"

gcloud run deploy nexus-ems-backend \
  --image "${REGION}-docker.pkg.dev/${PROJECT_ID}/nexus-ems/backend:latest" \
  --region "${REGION}" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --add-cloudsql-instances "${CLOUDSQL_CONN}" \
  --set-env-vars "NODE_ENV=production,RUN_MIGRATIONS=true" \
  --set-secrets "DATABASE_URL=EMS_DATABASE_URL:latest,JWT_SECRET=EMS_JWT_SECRET:latest,QR_HMAC_SECRET=EMS_QR_HMAC_SECRET:latest"

BACKEND_URL=$(gcloud run services describe nexus-ems-backend --region "${REGION}" --format="value(status.url)")
echo "Backend URL: ${BACKEND_URL}"

echo "Building and deploying frontend..."
cat <<EOF > ./frontend/.env.production
NEXT_PUBLIC_API_URL=${BACKEND_URL}/api
NEXT_PUBLIC_COMPANY_NAME=NexusCorp Enterprise
EOF
gcloud builds submit ./frontend \
  --tag "${REGION}-docker.pkg.dev/${PROJECT_ID}/nexus-ems/frontend:latest"
rm -f ./frontend/.env.production

gcloud run deploy nexus-ems-frontend \
  --image "${REGION}-docker.pkg.dev/${PROJECT_ID}/nexus-ems/frontend:latest" \
  --region "${REGION}" \
  --platform managed \
  --allow-unauthenticated \
  --port 3000

FRONTEND_URL=$(gcloud run services describe nexus-ems-frontend --region "${REGION}" --format="value(status.url)")

echo "Updating backend FRONTEND_URL CORS & QR verification base..."
gcloud run services update nexus-ems-backend \
  --region "${REGION}" \
  --update-env-vars "FRONTEND_URL=${FRONTEND_URL}"

echo "Deployment complete!"
echo "Frontend: ${FRONTEND_URL}"
echo "Backend:  ${BACKEND_URL}"
