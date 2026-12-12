# Gather - Event Ticket Booking System

A full-stack event discovery and ticket booking application built for the Incubyte TDD Kata. Gather includes a React single-page application, a NestJS REST API, PostgreSQL persistence, JWT authentication, role-based admin access, event search, booking and cancellation workflows.

> **Assessment integrity note:** The earlier project history did not show test-first development. This completion pass adds one genuine Red-Green-Refactor sequence, documented with its commits in [TEST_REPORT.md](TEST_REPORT.md). The full unedited AI chat export is still missing; do not present this README or the architecture advice PDF as a transcript.

## Features

### Authentication and authorization
- Register and log in with email and password.
- Passwords are hashed with bcrypt.
- JWT bearer authentication protects event and booking APIs.
- Customer accounts are always created with the `USER` role; the public registration endpoint cannot grant admin privileges.
- Admin-only event creation, editing, deletion and seat additions.

### Event management and discovery
- Unique event codes enforced by a PostgreSQL unique constraint.
- Upcoming event listing and search by name/code, venue, category, date range and ticket-price range.
- Event creation and updates validate future event dates, positive prices and seat counts.
- Event deletion is rejected when booking history exists.
- Reducing an event's capacity below the number of tickets already booked is rejected.

### Booking and cancellation
- Whole-number ticket count of at least one.
- Conditional database update reserves seats atomically, preventing overselling under concurrent requests.
- Booking stores user, event, ticket count, unit price snapshot, total price, booking timestamp and status.
- Cancellation checks ownership, event start time and current booking status.
- A conditional status update and seat restoration run in one database transaction, so duplicate cancellation cannot restore seats twice.

## Technology

| Layer | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | NestJS 10, TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma 6 |
| Authentication | JWT, bcrypt |
| Validation | class-validator, class-transformer |
| API docs | Swagger / OpenAPI |
| Backend tests | Jest |
| Frontend tests | Vitest, React Testing Library |

## Prerequisites

- Node.js 22 or newer and npm.
- Docker Desktop / Docker Engine with Compose, or an existing PostgreSQL 14+ database.
- Git.

## Run locally

### 1. Start PostgreSQL

From the repository root, first create a local `.env` containing `POSTGRES_PASSWORD` if one does not already exist. Use a local password value and keep this file untracked. Then start PostgreSQL:

```bash
docker compose up -d postgres
```

### 2. Configure and start the backend

```bash
cd backend
```

If `backend/.env` does not already exist, create it from `.env.example`. Keep any existing `.env` and its `JWT_SECRET`; set the database credentials to match your PostgreSQL instance. Set a strong admin password before seeding; do not use example credentials in a deployed environment.

Install dependencies and create the database schema:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

The API runs at `http://localhost:3000`. Swagger documentation is available at `http://localhost:3000/api/docs`.

The seed script creates or promotes the configured admin only when `ADMIN_PASSWORD` is set. It also inserts three upcoming sample events. Sample events use relative future dates, so they remain upcoming when seeded.

### 3. Configure and start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env` from `.env.example` only if it does not already exist.

Open `http://localhost:5173`.

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret; use a strong random value |
| `JWT_EXPIRES_IN` | Token lifetime in seconds (default `86400`) |
| `PORT` | API port (default `3000`) |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated |
| `ADMIN_NAME` | Seed admin display name |
| `ADMIN_EMAIL` | Seed admin email |
| `ADMIN_PASSWORD` | Seed admin password; do not commit it |

### Frontend (`frontend/.env`)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API base URL, default `http://localhost:3000/api` |

## API reference

All routes are prefixed with `/api`. Except registration and login, endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create customer account |
| POST | `/auth/login` | Public | Log in |
| GET | `/events` | Authenticated | List upcoming events; supports filters |
| GET | `/events/search` | Authenticated | Search upcoming events |
| POST | `/events` | Admin | Create event |
| PUT | `/events/:id` | Admin | Update event |
| DELETE | `/events/:id` | Admin | Delete event without booking history |
| POST | `/events/:id/book` | Authenticated | Book tickets: `{ "tickets": 2 }` |
| POST | `/events/:id/add-seats` | Admin | Add capacity: `{ "seats": 50 }` |
| GET | `/bookings/me` | Authenticated | View own bookings |
| POST | `/bookings/:id/cancel` | Booking owner | Cancel before event starts |

Search query parameters: `q`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.

Supported categories: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `COMEDY`, `WORKSHOP`, `OTHER`.

## Architecture and data model

The SPA in `frontend/` calls the NestJS API in `backend/` through `frontend/src/lib/api.ts`. Nest controllers apply JWT and role guards, DTO validation is enforced by a global `ValidationPipe`, and services implement the booking and event rules using Prisma. PostgreSQL is the persistent store; there is no in-memory fallback.

```text
backend/prisma/       Prisma schema, migration, and seed
backend/src/auth/     Registration, login, JWT sessions
backend/src/events/   Event listing, search, and admin management
backend/src/bookings/ Booking and cancellation transactions
frontend/src/         React app, auth context, API client, styles, tests
backend/test/         PostgreSQL HTTP integration test
prompts/              AI transcript export instructions
screenshots/          Genuine application screenshots
```

`User` has many `Booking` records and `Event` has many `Booking` records. A booking belongs to exactly one user and one event; foreign keys restrict deleting either while booking history remains. `Event.code` and `User.email` are unique. `Booking` stores both `unitPrice` and `totalPrice` as snapshots so later event price changes do not alter past orders. Event capacity and available seats are stored together; booking changes available seats via a conditional atomic update inside a transaction.

## Technical decisions and limitations

- PostgreSQL constraints and conditional updates enforce uniqueness and seat availability under concurrent booking requests. Booking and cancellation pair inventory changes with booking writes inside Prisma transactions.
- JWT bearer tokens are returned by the API and kept by the SPA for authenticated requests. There is no refresh-token flow or server-side session revocation.
- Cancellation is allowed until the event start time. No configurable hours-before-event deadline or payment/refund integration is implemented.
- Automated coverage includes the core booking path, ownership checks, repeated cancellation, and a cancellation race that loses the conditional status update. Dedicated automated tests for simultaneous seat contention and all search filters are not present yet.
- The repository has no deployment configuration. Local example credentials and development CORS settings must be replaced for production.

## Tests

Backend unit tests:

```bash
cd backend
npm test
npm run test:cov
```

Frontend tests:

```bash
cd frontend
npm test
```

Build checks:

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

The backend has focused service tests and a PostgreSQL-backed HTTP integration test for registration, login, seeded-admin authorization, event creation, customer role enforcement, booking price snapshots, cancellation and idempotent seat restoration. Run `npm run test:e2e -- --runInBand` with the database migrated and seeded. Concurrency and comprehensive search-filter coverage remain useful follow-up work.

See [`TEST_REPORT.md`](TEST_REPORT.md) for commands run in this workspace, results, manually reported scenarios, and screenshot status. It distinguishes checks run during this completion pass from earlier results supplied for the project.

## Screenshots

The screenshot below is a genuine capture of the Swagger API documentation. Four genuine frontend screenshots are also present: events discovery, customer sign-in, event booking, and admin event management. The customer bookings list and cancelled-booking state are not pictured. See [`screenshots/README.md`](screenshots/README.md) for the inventory.

![Running Event Ticket Booking API documentation](screenshots/api-docs.png)

PostgreSQL remains the application's persistence layer. The PostgreSQL integration test used a process-only `DATABASE_URL` override against the isolated local test instance on port `55432`; the existing `backend/.env` was not modified.

## My AI Usage

AI tool used: **ChatGPT (OpenAI)**. In this completion session it reviewed the booking logic, added and ran the concurrent-cancellation regression through Red-Green-Refactor, and updated the verification and submission documentation. Earlier repository contents and their authorship were not independently verified. The owner reports personally performing the browser workflow checks in [TEST_REPORT.md](TEST_REPORT.md). AI suggestions should be reviewed against the code and tested. The complete unedited conversation export is not available in this workspace; see [prompts/README.md](prompts/README.md).

Review this account of AI assistance and update it if other AI tools or sessions were used. Be prepared to explain the booking transaction, authorization, validation, and tests.

The assessment requires the complete, unmodified AI conversation history in `prompts/`. `Ticket_System_Architecture_Advice.pdf` is present there, but it is architecture advice and does not contain this conversation's transcript. See [`prompts/README.md`](prompts/README.md) for the remaining transcript requirement.

## Assessment completion checklist

- [x] Run backend and frontend unit tests and production builds (see `TEST_REPORT.md`).
- [x] Run the PostgreSQL-backed integration flow and validate the Prisma schema (see `TEST_REPORT.md`).
- [ ] Extend automated coverage for concurrent booking contention, past-event booking, insufficient seats, and cancellation after event start.
- [x] Demonstrate a genuine Red-Green-Refactor cycle in the completion commits (details and SHAs in `TEST_REPORT.md`).
- [ ] Review every file and understand the code you submit.
- [x] Verify authorization and booking edge cases against the isolated PostgreSQL test instance (see `TEST_REPORT.md`).
- [ ] Replace example admin credentials and rotate JWT secret.
- [ ] Capture screenshots of the customer bookings list and cancelled-booking state.
- [x] Record actual command results in `TEST_REPORT.md`.
- [x] Document AI assistance and the missing transcript in `My AI Usage`.
- [ ] Add exact, complete AI conversation exports to `prompts/`.
- [x] Push the prepared commit to the confirmed public repository and check the published files.
- [ ] If deploying, configure production environment variables, CORS, database migrations and secure secrets.

## License

Created as an individual technical assessment project.
