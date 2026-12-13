# NexusCorp Enterprise Employee Management System (EMS)

Complete full-stack corporate Employee Management System featuring Role-Based Access Control (`ADMIN`, `HR`, `MANAGER`, `EMPLOYEE`), Front & Back PVC CR80 ID Card design with PDF export, and cryptographically signed QR employee verification, engineered for **Google Cloud Run + Cloud SQL**.

## Architecture

- **Frontend (`frontend/`)**: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + `qrcode.react` + `lucide-react`
- **Backend (`backend/`)**: Node.js + Express.js + TypeScript + Zod + JWT + Helmet + `pdfkit` + `qrcode`
- **Database (`backend/prisma/`)**: PostgreSQL + Prisma ORM (`User`, `Department`, `Employee`, `IDCard`, `LeaveRequest`, `AttendanceRecord`, `AuditLog`)
- **Security**:
  - Strict RBAC enforced at API middleware & field-sanitization layer (`ADMIN`, `HR`, `MANAGER`, `EMPLOYEE`)
  - HMAC-SHA256 signed QR tokens with constant-time verification, SHA-256 token hash lookup, instant revocation, and audit logging
  - Helmet headers, rate limiting, bcryptjs password hashing, and Cloud Run `trust proxy` support

## Quick Start (Local Development)

1. **Start PostgreSQL** (via local Postgres or Docker):
   ```bash
   docker compose up -d postgres
   ```
2. **Configure Backend**:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   npm run dev
   ```
3. **Configure Frontend**:
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) and sign in with any seeded demo role (password: `Nexus@2026`):
   - **Admin**: `admin@nexuscorp.io`
   - **HR**: `hr@nexuscorp.io`
   - **Manager**: `manager@nexuscorp.io`
   - **Employee**: `employee@nexuscorp.io`

## Google Cloud Run + Cloud SQL Deployment

1. **Provision Cloud SQL (PostgreSQL 16)**:
   ```bash
   gcloud sql instances create nexus-ems-pg \
     --database-version=POSTGRES_16 \
     --tier=db-f1-micro \
     --region=us-central1
   gcloud sql databases create nexus_ems --instance=nexus-ems-pg
   gcloud sql users create ems_user --instance=nexus-ems-pg --password="STRONG_PASSWORD"
   ```
2. **Store Secrets in Secret Manager**:
   - `EMS_DATABASE_URL`: `postgresql://ems_user:STRONG_PASSWORD@localhost/nexus_ems?host=/cloudsql/PROJECT_ID:us-central1:nexus-ems-pg`
   - `EMS_JWT_SECRET`: random 64-char secret
   - `EMS_QR_HMAC_SECRET`: random 64-char secret
3. **Deploy via Cloud Build**:
   Update `_BACKEND_API_URL` and `_FRONTEND_URL` in `cloudbuild.yaml` and run:
   ```bash
   gcloud builds submit --config=cloudbuild.yaml .
   ```
