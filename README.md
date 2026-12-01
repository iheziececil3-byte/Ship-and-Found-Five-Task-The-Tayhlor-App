# Tayhlor

## 1. What this is

Tayhlor is a dedicated web application for an independent bespoke tailoring shop that manages customer measurement records, clothing orders, and two-stage payments—a 70% deposit before work begins and a 30% balance upon collection and fitting—so that customers and the tailor operate on verified, recorded information without continuous manual status inquiries.

The application serves two primary user roles with strictly segregated interfaces and permissions:
- **Customers**: Individuals who commission bespoke garments, maintain their personal measurement profiles, submit clothing orders, review quotes and proposed completion dates, pay required deposits and balances when unlocked, and track live order progress from submission to completion.
- **The Tailor (Shop Owner / Administrator)**: The craftsperson and business administrator who manages incoming orders, accepts or declines commissions with explicit pricing and completion timeframes, reviews customer measurements for active clients, logs garment fittings, tracks outstanding balances, and curates tailor-approved FAQ source documentation.

Tayhlor replaces scattered informal messaging channels, physical paper ledgers, and verbal agreements with a centralized, auditable system. Its guiding operational rule is verification: order progress, completion estimates, payment receipts, and business policies must reflect authoritative database records, never speculative promises or ungrounded responses.

---

## 2. Status

### Completed
- **Design System & Typography (`Task-01`)**: Integrated Material Design 3 design tokens in `src/styles/tokens.css` and mapped them to `tailwind.config.ts`, establishing semantic color roles (`primary`, `secondary`, `surface`, `outline-variant`), a 15-style fluid typography scale using `Lora` and `Manrope`, 3-tier elevation shadows (`soft`, `medium`, `hard`), and custom browser head assets (`src/app/icon.svg`, `src/app/opengraph-image.tsx`).
- **Application Shell & Role-Aware Navigation**: Established Next.js 14 App Router layout (`src/app/layout.tsx`) with font optimization, client-side session hydration via `SessionProvider` (`src/components/providers/SessionProvider.tsx`), responsive landing page (`src/app/page.tsx`, including scheduled account-deletion confirmation banner), and session/role-aware `UserNav` (`src/components/navigation/UserNav.tsx`) and `HeroActions` (`src/components/home/HeroActions.tsx`).
- **Database-Backed Sessions & Custom Prisma Adapter**: Upgraded NextAuth.js v4 (`src/lib/auth.ts`) from stateless JWT tokens to database-backed sessions (`strategy: 'database'`) backed by a custom Prisma adapter (`src/lib/db-adapter.ts`). Logins via `/api/auth/sign-in` (`src/app/api/auth/sign-in/route.ts`) or Google OAuth generate a fresh cryptographically random opaque session token (`src/lib/session-token.ts`), store only its SHA-256 hash in the `Session` table, and set an `HttpOnly`, `SameSite=Lax` (and `Secure` in production) session cookie (`src/lib/session-cookie.ts`) with a 7-day expiry (`SESSION_MAX_AGE_SECONDS`).
- **Customer Registration, Breach Checking & Hard-Gated Email Verification (`FR-01`, `FR-05`)**:
  - `POST /api/auth/register` (`src/app/api/auth/register/route.ts`) validates payloads with Zod (`src/lib/validations/auth.ts`), prevents duplicate emails (`409` / Prisma `P2002`), checks candidate passwords against Have I Been Pwned via k-anonymity (`src/lib/breached-passwords.ts`, failing closed with HTTP `503` if the lookup is unavailable), hashes passwords with 12 rounds of `bcryptjs` (`src/lib/passwords.ts`), generates a 6-digit numeric code via `crypto.randomInt` expiring in 7 minutes (`src/lib/verification-code.ts`), applies `recordEnvironment` isolation tags, and dispatches welcome and verification emails asynchronously.
  - Verification routes (`src/app/auth/verify/page.tsx`, `src/app/api/auth/verify-email/route.ts`, `src/app/api/auth/resend-verification/route.ts`) enforce single-use 6-digit codes, clear the code immediately upon verification, and issue a single-use handshake token (`src/lib/verification-token.ts`) to start a database session automatically (`Hard Gating` shipped on `master`; a `Soft Gating` variant was also built and committed separately on branch `feature/soft-gating`).
- **Password Reset by Email & Multi-Device Session Invalidation (`FR-03`)**:
  - `POST /api/auth/password-reset` and `POST /api/auth/password-reset/confirm` (`src/app/api/auth/password-reset/route.ts`, `src/app/api/auth/password-reset/confirm/route.ts`) issue single-use stateless HMAC links (`src/lib/password-reset.ts`), return non-enumerating responses, enforce HIBP breach checks on new passwords, perform conditional atomic password updates, and delete all active `Session` rows for the user inside a transaction so password resets sign out every device.
- **Unified Auth Page & Privacy-Safe State Carry-Over (`src/app/auth/page.tsx`)**: Renders sign-in, sign-up, and password-reset views from URL parameters using local React state (`useState`). Clicking **"Forgot password?"** preserves the typed email in `UnifiedAuthPage` state (`carriedResetEmail`) rather than placing PII into URL query strings.
- **Transactional SMTP Email Delivery (`src/lib/email.ts`)**: Replaced sandbox-restricted email delivery with Nodemailer over SMTP (supporting Brevo/Gmail SMTP) through a single `sendEmail` transport path, with branded HTML + plain-text templates for verification codes, welcome messages, password resets, and order acceptance notifications.
- **IP-Based Sliding-Window Rate Limiting & Retry Countdown (`src/lib/rate-limit.ts`, `src/middleware.ts`)**: Protects `/api/auth/register`, `/api/auth/sign-in`, `/api/auth/password-reset`, `/api/auth/password-reset/confirm` (5 requests per 1 minute per IP) and `/api/auth/resend-verification`, `/api/auth/verify-email` (5 requests per 10 minutes per IP) via Upstash Redis (`@upstash/ratelimit`, `@upstash/redis`) with an in-memory local fallback, failing closed (`503`) on remote store errors. Sets `RateLimit-*` / `Retry-After` headers and a client retry cookie consumed by `useRateLimitCountdown` (`src/lib/use-rate-limit-countdown.ts`).
- **Route Protection & Role Segregation (`src/middleware.ts`)**: Enforces authentication and role checks across `/customer/*`, `/tailor/*`, `/api/customer/*`, and `/api/tailor/*` by verifying database sessions via `/api/auth/session`, returning `401` on unauthenticated API calls, redirecting unauthenticated page requests to `/auth?mode=login`, and returning `403 Forbidden` on cross-role access.
- **Customer Dashboard, Reliable Logout & Legal Account Deletion (`FR-72`, `FR-73`)**:
  - Built `/customer/dashboard` (`src/app/customer/dashboard/page.tsx`, `src/components/customer/CustomerDashboardView.tsx`), terms/privacy disclosures (`src/app/terms/page.tsx`, `src/components/terms/TermsContent.tsx`, `src/components/terms/TermsModal.tsx`), and network-resilient `SignOutButton` (`src/components/customer/SignOutButton.tsx`) that waits for server session revocation before redirecting so offline failures cannot cause a false logout.
  - Built `/customer/settings` (`src/app/customer/settings/page.tsx`, `src/components/customer/AccountDeletionPanel.tsx`) and `DELETE /api/user/delete-request` (`src/app/api/user/delete-request/route.ts`), which anonymises profile fields (`fullName`, `email`, `phone`, `passwordHash`, `googleSubject`), deletes all sessions, clears the cookie, and sets a 30-day `scheduledForDeletionAt` grace period (`isAnonymised: true`) while preserving the `User` tombstone for statutory financial foreign keys.
  - Added idempotent scheduled purge script (`scripts/purge-deleted-users.mjs`, run via `npm run purge:deleted-users`) to wipe `Session`, `Measurement`, `AssistantMessage`, and personal `ContactAudit` values once the 30-day grace period elapses.
- **Tailor Dashboard & Order Acceptance (`FR-30`, `FR-31`, `FR-33`, `FR-51`)**: Built `/tailor/dashboard` (`src/app/tailor/dashboard/page.tsx`, `src/components/tailor/TailorDashboardView.tsx`) with page-level `TAILOR` role enforcement and `acceptOrder` server action (`src/app/tailor/dashboard/actions.ts`), allowing the tailor to accept `SUBMITTED` orders with an exact NGN quote (stored in integer kobo) and proposed completion date, write an append-only `OrderStatusAudit` record in a database transaction, and trigger `sendOrderAcceptedEmailInBackground`.
- **Database Schema & Migrations (`prisma/schema.prisma`)**: Expanded to 13 Prisma models (`User`, `Session`, `Business`, `Measurement`, `Order`, `OrderStatusAudit`, `Fitting`, `Payment`, `PaymentAttempt`, `FAQDocument`, `FAQChunk`, `AssistantMessage`, `ContactAudit`) across 10 version-controlled migrations (`20261102151000_init` through `20261130120000_add_account_deletion_fields`).
- **Branching, PR & Bootcamp Defence Artifacts**: Completed PR workflow ([Pull Request #1](https://github.com/iheziececil3-byte/Ship-and-Found-Five-Task-The-Tayhlor-App/pull/1)), aligned `docs/tayhlor_prd_v0.4.md`, `AGENTS.md`, and `.agents/rules/*` with implemented verification/deletion behavior, and compiled engineering artifacts across `Task-01-design-system/` through `Task-05-sessions-compliance-defence/`.

### Partially completed
- **Database Model Operationalization**: `User`, `Session`, `Order`, `OrderStatusAudit`, `Measurement`, `AssistantMessage`, and `ContactAudit` are actively queried/mutated by runtime auth, tailor acceptance, deletion, and purge flows. The remaining schema models (`Business`, `Fitting`, `Payment`, `PaymentAttempt`, `FAQDocument`, `FAQChunk`) are defined in Prisma and migrations but do not yet have full end-to-end UI or API workflows.
- **Customer & Tailor Workflows**: The `/customer/dashboard` shell, `/customer/settings` deletion flow, and `/tailor/dashboard` `SUBMITTED`-order acceptance flow are operational; customer measurement CRUD, customer order submission/cancellation, order status filtering, decline reasons, fitting logs, and tailor contact edits remain to be wired up.
- **Google OAuth Account Linking (`FR-01`)**: Google OAuth integrates with `prismaAdapter`, while explicit confirmation before linking an existing email/password account remains unbuilt.

### Not started
- **Customer Measurement Management (`FR-10`, `FR-11`)**: Customer-facing UI and APIs to create, edit, and delete measurement profiles, plus immutable measurement snapshot capture on order submission.
- **Remaining Order Lifecycle & Fitting Records (`FR-20` – `FR-33`)**: Customer order submission form, tailor decline/cancel actions, progress transitions (`IN_PROGRESS`, `READY_FOR_COLLECTION`, `COMPLETED`), and `Fitting` recording (`SATISFACTORY` / `ALTERATIONS_REQUIRED`).
- **Paystack Payment Processing (`FR-40` – `FR-46`)**: Server-side 70% deposit and 30% balance checkout initiation, Paystack webhook HMAC verification, server-side transaction verify endpoint, missed-webhook re-check job, and manual refund logging.
- **AI FAQ Assistant (`FR-60` – `FR-64`)**: Tailor FAQ document approval workflow, heading/paragraph chunking, Google Gemini embeddings with `pgvector` similarity retrieval, source citations, and strict decline responses.
- **Customer Personal Data Export (`FR-72`)**: Self-service export of customer profile, measurement, and order records.
- **Automated Test Suite (`SEC-12`, `FR-04`)**: Automated integration and authorization tests across every page and API route.

---

## 3. The stack, with reasons

| Technology | Role in Project | Selection Rationale | Usage Status |
| :--- | :--- | :--- | :--- |
| **Next.js 14 (App Router)** | Full-Stack Application Framework | Locked framework per PRD Section 1. Provides React Server Components, server actions, API route handlers, and Edge middleware in one codebase. | Operational across `src/app/`, server actions, API routes, and `src/middleware.ts`. |
| **TypeScript 5** | Static Type System | Enforces compile-time type safety across Prisma models, Zod schemas, NextAuth augmentations, and UI components. | Operational across `src/`, `prisma/`, and configuration files. |
| **Prisma ORM 5.21** | Data Modeling & Query Layer | Locked per PRD Section 1 & 8.2. Generates deterministic TypeScript clients and manages version-controlled SQL migrations. | Operational with 13 models and 10 migrations (`User`, `Session`, `Order`, `OrderStatusAudit` active in app; `Measurement`, `AssistantMessage`, `ContactAudit` handled in purge job). |
| **PostgreSQL** | Relational Database | Selected per PRD Q12 and `database.md` (Vercel Postgres with `pgvector` in production; local PostgreSQL in dev). Provides ACID transactions and vector search readiness. | Operational locally; 10 SQL migrations defined in `prisma/migrations/`. |
| **Auth.js / NextAuth 4.24** | Authentication & Database Sessions | Adopted working assumption per PRD Q6 and `accounts-and-access.md`. Paired with `prismaAdapter` (`strategy: 'database'`) for revocable server-side sessions and Google OAuth support. | Operational for database sessions, `/api/auth/sign-in`, sign-out, and optional Google OAuth. |
| **Tailwind CSS 3.4** | Utility-First CSS Framework | Implements the Task 1 Design System via CSS custom property tokens (`src/styles/tokens.css`), typography classes, and responsive layouts. | Operational across all frontend components. |
| **Zod 3.23** | Schema Validation | Enforces strict server-side boundary validation (`SEC-07`) and input normalization across auth and account payloads. | Operational across `src/lib/validations/auth.ts` and API routes. |
| **bcryptjs 2.4** | Password Hashing | Provides salted password hashing (12 salt rounds) before database storage (`SEC-09`). | Operational in `src/lib/passwords.ts`, registration, sign-in, and password reset. |
| **Upstash Redis (`@upstash/ratelimit`, `@upstash/redis`)** | Distributed Rate Limiting | Provides sliding-window IP rate limiting across serverless instances, falling back to an in-memory sliding window in local development. | Operational in `src/lib/rate-limit.ts` and `src/middleware.ts`. |
| **Have I Been Pwned Range API** | Compromised Password Check | Checks candidate passwords via k-anonymity (only a 5-character SHA-1 prefix is sent) during sign-up and password reset. | Operational in `src/lib/breached-passwords.ts`. |
| **Nodemailer 7** | Transactional SMTP Email | Sends all application email through configurable SMTP (Brevo/Gmail), avoiding vendor lock-in and sandbox recipient limits. | Operational in `src/lib/email.ts` (verification codes, welcome, password resets, order acceptance). |
| **Paystack (Planned)** | Payment Gateway | Exclusive NGN payment provider (`PRD 5.1`, `payments.md`) for 70% deposits and 30% balances. | Planned; `Payment` & `PaymentAttempt` tables and `.env.example` keys prepared. |
| **Google Gemini API (Planned)** | Vector Embeddings & FAQ RAG | Designated in PRD Section 7 & `faq-assistant.md` for approved document embeddings and grounded FAQ answers. | Planned; `FAQDocument`, `FAQChunk`, and `AssistantMessage` models prepared. |

---

## 4. Getting started

These instructions guide a developer starting from a fresh clone on a clean machine to a running local instance.

### Prerequisites
- **Node.js**: Version `18.17.0` or higher (Node 20.x LTS recommended).
- **npm**: Version `9.x` or higher (shipped with Node.js).
- **PostgreSQL**: Version `15.x`, `16.x`, or `17.x` installed and running locally, or access to a cloud PostgreSQL instance (e.g., Vercel Postgres, Neon, or Supabase).
- **Git**: Installed and configured.

### 1. Clone the Repository
```bash
git clone https://github.com/iheziececil3-byte/Ship-and-Found-Five-Task-The-Tayhlor-App.git
cd Ship-and-Found-Five-Task-The-Tayhlor-App
```

### 2. Install Project Dependencies
```bash
npm install
```

### 3. Configure Local Environment Variables
Create a local `.env` file by copying the template:
```bash
cp .env.example .env
```
Open `.env` in an editor and update the required values for your local environment:
- **`POSTGRES_PRISMA_URL`**: Set your PostgreSQL connection string (e.g., `postgresql://postgres:yourpassword@localhost:5433/tayhlor?schema=public`).
  - *Note for standard local PostgreSQL*: Ensure `&pgbouncer=true` is omitted from your local URL if you are connecting directly to PostgreSQL without a PgBouncer proxy.
- **`POSTGRES_URL_NON_POOLING`**: For local development, set this to the same connection string as `POSTGRES_PRISMA_URL`.
- **`NEXTAUTH_SECRET`**: Generate a secure random string (e.g., via `openssl rand -base64 32`) and assign it here.
- **`NEXTAUTH_URL`**: Keep as `http://localhost:3000`.
- **`RECORD_ENVIRONMENT`**: Keep as `"TEST"` for local development.
- **`SMTP_*`**: Configure SMTP credentials (e.g., Brevo or Gmail SMTP with App Password) so verification codes and password resets can be delivered.
- **`UPSTASH_REDIS_REST_*`**: Optional locally (falls back to an in-memory sliding window when omitted); required in production.

### 4. Prepare the Database
Ensure your PostgreSQL instance has a database matching your connection string (for example, named `tayhlor`). If it does not exist, create it:
```bash
createdb -U postgres tayhlor
```
Generate the Prisma Client types and apply the pending migrations manually:
```bash
npx prisma generate
npx prisma migrate deploy
```

### 5. Start the Development Server
```bash
npm run dev
```

### 6. Verify the Application
1. Open your browser and navigate to `http://localhost:3000`.
2. Click **"Get Started"** or visit `http://localhost:3000/auth?mode=signup`.
3. Register a test customer account with a full name, email, phone number, and non-breached password.
4. You will be routed to `/auth/verify` (Hard Gating). Enter the 6-digit verification code sent to your email (expires in 7 minutes) to verify your account and start your database session on `/customer/dashboard`.
5. Optional checks:
   - Run the scheduled purge script safely: `npm run purge:deleted-users`
   - Open Prisma Studio (`npx prisma studio`) to inspect the `User` and `Session` tables (tokens are stored only as SHA-256 hashes in `Session.hashedToken`).

### Common Troubleshooting
- **Database Connection Refused (`ECONNREFUSED`)**: Verify PostgreSQL is running on the configured host/port and credentials in `.env` match.
- **Unique Constraint Violation (`P2002`)**: Registration fails with HTTP `409` if an account with that email already exists.
- **Missing Secret Warning**: Confirm `NEXTAUTH_SECRET` is populated in `.env` and restart the server.
- **Breach Lookup Unavailable (`503`)**: Sign-up and password reset fail closed if the outbound Have I Been Pwned API call cannot complete.

---

## 5. Environment variables

The table below lists all environment variables defined across the codebase, Prisma configuration, and `.env.example`.

| Variable Name | Purpose | Required | Where or Why Used |
| :--- | :--- | :--- | :--- |
| `POSTGRES_PRISMA_URL` | Connection string for runtime Prisma queries | **Required** | Referenced in `prisma/schema.prisma` (`url = env(...)`). |
| `POSTGRES_URL_NON_POOLING` | Direct unpooled connection string for Prisma CLI and migrations | **Required** | Referenced in `prisma/schema.prisma` (`directUrl = env(...)`). |
| `POSTGRES_URL` | Pooled runtime connection string for Vercel Postgres hosting | Optional locally | Documented in `.agents/rules/env.md` for production connection pooling. |
| `POSTGRES_USER`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE` | Individual Postgres credential components | Optional | Provided for reference in Vercel Postgres breakdowns. |
| `RECORD_ENVIRONMENT` | Marker distinguishing `LIVE`, `TEST`, and `PREVIEW` records | Optional (defaults to `LIVE`) | Read in registration, adapter, tailor dashboard, rate limiter prefixing, and `scripts/purge-deleted-users.mjs`. |
| `NEXTAUTH_URL` | Canonical base URL for Auth callbacks and password reset links | **Required** (in production) | Used by NextAuth and `/api/auth/password-reset`. |
| `NEXTAUTH_SECRET` | Cryptographic secret used for NextAuth, verification handshakes, and HMAC reset tokens | **Required** | Read in `src/lib/auth.ts`, `src/lib/verification-token.ts`, and `src/lib/password-reset.ts`. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for shared rate-limit counters | Optional locally; **Required** in production | Read in `src/lib/rate-limit.ts` (uses in-memory fallback when omitted locally). |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token for shared rate-limit counters | Optional locally; **Required** in production | Read in `src/lib/rate-limit.ts`. |
| `GOOGLE_CLIENT_ID` | Client ID for Google OAuth sign-in | Optional | Read in `src/lib/auth.ts` to enable the Google provider. |
| `GOOGLE_CLIENT_SECRET` | Client Secret for Google OAuth sign-in | Optional | Read in `src/lib/auth.ts` with `GOOGLE_CLIENT_ID`. |
| `PAYSTACK_SECRET_KEY` | Paystack secret key for verification and refunds | Planned | Documented in `.agents/rules/payments.md` and `.env.example`. |
| `PAYSTACK_PUBLIC_KEY` | Paystack public key for client-side checkout | Planned | Documented in `.agents/rules/payments.md` and `.env.example`. |
| `PAYSTACK_WEBHOOK_SECRET` | Secret hash for Paystack webhook signature verification | Planned | Documented in `.agents/rules/payments.md` and `.env.example`. |
| `SMTP_HOST` | SMTP server hostname (e.g., `smtp.gmail.com` or Brevo relay) | **Required** where email is sent | Read in `src/lib/email.ts`. |
| `SMTP_PORT` | SMTP server port (`465` TLS or `587` STARTTLS) | **Required** where email is sent | Read in `src/lib/email.ts`. |
| `SMTP_SECURE` | Implicit TLS toggle (`true` for 465, `false` for 587) | **Required** where email is sent | Read in `src/lib/email.ts`. |
| `SMTP_USER` | SMTP authentication username | **Required** where email is sent | Read in `src/lib/email.ts` (server-side secret). |
| `SMTP_PASSWORD` | SMTP password or app password | **Required** where email is sent | Read in `src/lib/email.ts` (server-side secret). |
| `SMTP_FROM_EMAIL` | Verified sender email address | **Required** where email is sent | Read in `src/lib/email.ts`. |
| `SMTP_FROM_NAME` | Sender display name (defaults to `Tayhlor`) | Optional | Read in `src/lib/email.ts`. |
| `GEMINI_API_KEY` | Google Gemini API key for FAQ embeddings and answers | Planned | Documented in `.agents/rules/faq-assistant.md` and `.env.example`. |

*Security note: In accordance with `ENV-03` and `SEC-06`, actual secrets, credentials, and API keys are never committed to version control and remain confined to `.env` or deployment secret stores.*

---

## 6. What this deliberately does not do

The following functional boundaries are intentionally excluded from the Tayhlor application scope based on PRD Section 5.2 and architectural decisions:

- **Multi-Tenancy and Multi-Shop SaaS**: Tayhlor is architected specifically for one tailoring business owned and managed by the tailor (`PRD 5.1`, `PRD 5.2`). It deliberately excludes tenant switching, multi-shop databases, or SaaS organization management.
- **Marketplace or Tailor Discovery**: The application is not a directory or aggregator for discovering external tailors (`PRD 5.2`).
- **Inventory and Raw Materials Management**: Does not track fabric rolls, thread stock, buttons, zippers, or workshop equipment inventory (`PRD 5.2`).
- **Accounting, Payroll, and Tax Operations**: Business bookkeeping, staff wage calculation, and statutory tax filing are excluded (`PRD 5.2`).
- **Native Mobile Applications**: Responsive web only (`PRD 5.2`, `REQ-04`).
- **AI-Generated Pricing Quotes**: The application never generates or estimates pricing. Every quoted total and proposed completion date is explicitly entered by the tailor upon order acceptance (`PRD 5.2`, `FR-31`).
- **Real-Time Instant Messaging**: Communication occurs through dashboard status updates and transactional email (`PRD 5.2`, `FR-50`, `FR-51`).
- **Automated Refund Processing**: The tailor processes refunds manually in Paystack and records the refund state in Tayhlor (`PRD 5.2`, `FR-46`).
- **Secondary Payment Providers**: Paystack is the single supported payment provider for v1 (`PRD 5.2`).
- **Garment Reference Image Uploads & Courier Delivery**: Reference image uploads and courier dispatch workflows are excluded; collection is physical for fitting (`PRD 5.2`, `REQ-02`).

---

## 7. Known defects

The following known defects and architectural gaps have been verified in the current repository state:

1. **Missing `businessId` Column for Multi-Shop Isolation**
   - **Location**: [`prisma/schema.prisma`](prisma/schema.prisma) and [`src/app/tailor/dashboard/page.tsx`](src/app/tailor/dashboard/page.tsx)
   - **Description**: While single-shop Tayhlor filters queries by `TAILOR` role and `recordEnvironment`, there is no `businessId` foreign key or session claim scoping `User`, `Order`, or `Payment` rows to a specific `Business` record.
   - **Impact**: Acceptable for the single-shop v1 scope, but prevents multi-shop isolation if expanded beyond one shop.

2. **No Dedicated Tailor Onboarding / Promotion UI**
   - **Location**: [`src/app/api/auth/register/route.ts`](src/app/api/auth/register/route.ts)
   - **Description**: Public registration intentionally hardcodes `role: 'CUSTOMER'` (`ACC-02`). There is currently no invite-code flow or owner bootstrap script to create or promote a `TAILOR` account without manual database access (e.g., via Prisma Studio).

3. **Password Hashing Algorithm Discrepancy with Proposed Security Rule (`SEC-10`)**
   - **Location**: [`src/lib/passwords.ts`](src/lib/passwords.ts) vs [`.agents/rules/security.md`](.agents/rules/security.md)
   - **Description**: Proposed rule `SEC-10` recommends Argon2id, whereas the current implementation uses `bcryptjs` with 12 salt rounds.

4. **PgBouncer Parameter Compatibility in Local PostgreSQL Environments**
   - **Location**: [`prisma/schema.prisma`](prisma/schema.prisma) and [`.env.example`](.env.example)
   - **Description**: `.env.example` demonstrates `&pgbouncer=true` for Vercel Postgres pooled connections; developers running direct local PostgreSQL must omit that query parameter to avoid connection errors.

5. **Absence of an Automated Test Framework (`SEC-12`, `FR-04`)**
   - **Location**: [`package.json`](package.json)
   - **Description**: `package.json` does not yet include an automated test runner (such as Vitest or Jest) or automated tests covering every route, role permission, and ownership boundary.

*(Resolved since earlier audits: `/customer/dashboard` and `/tailor/dashboard` 404s have been implemented; `SignOutButton` has been fixed to wait for server confirmation before redirecting so offline failures cannot leave an active database session behind; and PRD / rules files have been aligned to the 7-minute 6-digit verification code.)*

---

## 8. Branching & Pull Request Workflow Verification

- **Pull Request URL**: [Pull Request #1: Information Design & Fluid Typography](https://github.com/iheziececil3-byte/Ship-and-Found-Five-Task-The-Tayhlor-App/pull/1) (`feature01-information-design` -> `master`)
- **Additional Feature Branch**: `feature/soft-gating` (demonstrating the Soft Gating alternative on registration and dashboard banner verification while keeping Hard Gating active on `master`).

---

## 9. Documentation

- **Source of Truth & Rules**: [`AGENTS.md`](AGENTS.md), [`docs/tayhlor_prd_v0.4.md`](docs/tayhlor_prd_v0.4.md), and [`.agents/rules/`](.agents/rules/)
- **Bootcamp Tasks & Defense Records**:
  - [`Task-01-design-system/`](Task-01-design-system/) — Design tokens, color system, and typography setup
  - [`Task 02- Scaffolding/`](Task%2002-%20Scaffolding/) — App scaffold and baseline setup
  - [`Task-03-client-validation/`](Task-03-client-validation/) — Client-side validation & responsive typography evidence
  - [`Task 04-server-security/`](Task%2004-server-security/) — Server validation, hashing benchmarks, rate limiting, and security interview answers
  - [`Task-05-sessions-compliance-defence/`](Task-05-sessions-compliance-defence/) — Database sessions, gating defense, login/logout edge cases, retention matrix, privacy policies, owner interview, state management notes, and technical handbook

---

## Published Article

- [The Email Sandbox Trap: Why I Had to Rip Out My Email Provider Mid-Build](https://www.linkedin.com/pulse/email-sandbox-trap-why-i-had-rip-out-my-provider-middle-cecil-ihezie-vpmze)
