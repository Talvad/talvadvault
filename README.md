# Vault — Pawn Brokerage Platform

Monolithic repository containing a **Next.js 16** frontend (with **Cache Components**, **Partial Prerendering**, and **Tailwind CSS**) and an **AWS SAM** backend (**Amazon Cognito** admin auth, **API Gateway HTTP API**, **AWS Lambda** Node.js 22 TypeScript, and **Amazon DynamoDB**). Each repository (`frontend/` and `backend/`) is completely self-contained with its own copy of domain schemas and interest calculations.

## Project Structure

- `frontend/` — Next.js 16 App Router (`cacheComponents: true`, `partialPrefetching: true`, `proxy.ts`, Tailwind CSS v4)
- `backend/` — AWS SAM (`template.yaml`, Lambda handlers, DynamoDB `PawnItemsTable`, Cognito `Admins` group)

## 1. Deploy the AWS SAM Backend

```bash
cd backend
npm install
sam validate --template-file template.yaml --lint
sam build --template-file template.yaml
sam deploy --guided
```

Create an initial Cognito user in the `Admins` group using the stack's `UserPoolId` output:

```bash
./scripts/create-admin.sh <UserPoolId> admin@yourdomain.com 'StrongPass#2026' us-east-1
```

## 2. Configure & Run the Next.js 16 Frontend

Copy the SAM outputs into `frontend/.env.local`:

```bash
cd frontend
cp .env.example .env.local
# Populate PAWN_API_URL, COGNITO_USER_POOL_ID, COGNITO_CLIENT_ID, AWS_REGION
npm install
npm run dev
```

- Public Landing Page: `http://localhost:3000`
- Admin Login & Dashboard: `http://localhost:3000/admin`

## 3. Verification Commands

```bash
# Backend typecheck, tests, and SAM build
cd backend && npm run typecheck && npm test && sam validate --template-file template.yaml --lint && sam build --template-file template.yaml

# Frontend typecheck, tests, and Next.js 16 production build
cd frontend && npm run typecheck && npm test && npm run build
```
