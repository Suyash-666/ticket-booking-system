# Verification report

Date: 2026-12-12. Commands below were run from this workspace unless marked as previously reported by the project owner.

## Automated checks run in this completion pass

| Area | Command | Result |
|---|---|---|
| Backend unit tests | `cd backend; npm test -- --runInBand` | Passed: 2 suites, 10 tests. |
| Backend HTTP integration | `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/event_booking?schema=public npm run test:e2e -- --runInBand` | Passed: 1 suite, 1 flow test against the isolated local PostgreSQL test instance. Covers customer registration/login, seeded admin authorization, event creation, role rejection, booking price snapshot, cancellation and idempotent seat restoration. |
| Backend build | `cd backend; npm run build` | Passed (`nest build`, exit code 0). |
| Frontend tests | `cd frontend; npm test` | Passed: 1 test file, 1 test. Needed elevated filesystem access because sandboxed esbuild could not read a parent directory. |
| Frontend build | `cd frontend; npm run build` | Passed: TypeScript and Vite production build; 1,579 modules transformed. Needed elevated filesystem access for the same esbuild restriction. |
| Prisma schema | `cd backend; npx prisma validate` | Passed: schema valid. |
| Migration status | `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/event_booking?schema=public npx prisma migrate status` | Passed: one migration found; database schema up to date. |
| Frontend dependency audit | `cd frontend; npm audit --json` | Reviewed. npm reports 6 vulnerabilities: 3 moderate, 1 high, 2 critical. The reported automatic fix requires a major Vitest upgrade to 5.1.2; no dependency changes were made during this pass. |

The backend unit, backend build, and Prisma validation commands ran successfully without elevated access. A migration-status check without the process-only override attempted the configured local port 5432 and returned Prisma `P1000`; no database or environment files were changed. The subsequent migration-status check used port 55432 and passed.

## Previously reported project checks

The existing README recorded a successful Prisma client generation, migration and seed on the isolated PostgreSQL instance, plus Swagger HTTP 200 and unauthenticated events HTTP 401 checks. These were not repeated during this completion pass. The backend `.env` was left untouched.

## Manual browser scenarios reported by the project owner

These are owner-reported manual checks, not automated test cases:

- Customer registration and login; admin login.
- Admin creates an event; duplicate event code `TEST2026` is rejected.
- Customer books two tickets for ₹499 each; displayed quantity is 2, total is ₹998, and available seats decrease from 20 to 18.
- Cancellation marks the booking `CANCELLED` and restores availability from 18 to 20; repeating cancellation does not restore seats again.
- Booking more tickets than are available is rejected.
- Customer is denied admin-only operations.

The test event used was `Test Music Festival` (`TEST2026`), ₹499, capacity 20. The integration test creates and cleans up its own uniquely coded event and user. The test event was not independently inspected or removed in this pass; check the test database before any public demo.

## Screenshots and remaining verification

`screenshots/api-docs.png` is an existing genuine Swagger screenshot. Frontend browser screenshots were not captured. See [`screenshots/README.md`](screenshots/README.md) for the exact capture list. Automated tests for concurrent contention, all search filters, and after-start cancellation are still desirable. Historical Red-Green-Refactor commits and the unedited AI conversation export are also absent; this report does not substitute for either.
