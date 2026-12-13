param(
  [Parameter(Mandatory = $true)][string]$ProjectId,
  [string]$Region = "us-central1",
  [string]$InstanceName = "nexus-ems-pg"
)

$ErrorActionPreference = "Stop"
$CloudSqlConn = "${ProjectId}:${Region}:${InstanceName}"

Write-Host "Setting GCP project to $ProjectId..."
gcloud config set project $ProjectId

gcloud artifacts repositories create nexus-ems `
  --repository-format=docker `
  --location=$Region `
  --description="NexusCorp EMS containers" 2>$null

$BackendImage = "${Region}-docker.pkg.dev/${ProjectId}/nexus-ems/backend:latest"
$FrontendImage = "${Region}-docker.pkg.dev/${ProjectId}/nexus-ems/frontend:latest"

Write-Host "Building backend image..."
gcloud builds submit ./backend --tag $BackendImage

Write-Host "Deploying backend to Cloud Run with Cloud SQL ($CloudSqlConn)..."
gcloud run deploy nexus-ems-backend `
  --image $BackendImage `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --port 8080 `
  --add-cloudsql-instances $CloudSqlConn `
  --set-env-vars "NODE_ENV=production,RUN_MIGRATIONS=true" `
  --set-secrets "DATABASE_URL=EMS_DATABASE_URL:latest,JWT_SECRET=EMS_JWT_SECRET:latest,QR_HMAC_SECRET=EMS_QR_HMAC_SECRET:latest"

$BackendUrl = (gcloud run services describe nexus-ems-backend --region $Region --format="value(status.url)").Trim()

Write-Host "Building frontend image for API $BackendUrl/api..."
"NEXT_PUBLIC_API_URL=$BackendUrl/api`nNEXT_PUBLIC_COMPANY_NAME=NexusCorp Enterprise" | Out-File -Encoding utf8 ./frontend/.env.production
try {
  gcloud builds submit ./frontend --tag $FrontendImage
} finally {
  Remove-Item -ErrorAction SilentlyContinue ./frontend/.env.production
}

Write-Host "Deploying frontend to Cloud Run..."
gcloud run deploy nexus-ems-frontend `
  --image $FrontendImage `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --port 3000

$FrontendUrl = (gcloud run services describe nexus-ems-frontend --region $Region --format="value(status.url)").Trim()

gcloud run services update nexus-ems-backend `
  --region $Region `
  --update-env-vars "FRONTEND_URL=$FrontendUrl"

Write-Host "Done! Frontend: $FrontendUrl | Backend: $BackendUrl"
