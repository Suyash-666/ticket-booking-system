# Verification report

Date: 2026-12-12. The current results below were run during this completion pass after the cancellation fix and refactor. The manual browser scenarios are separately identified as project-owner reports.

## Final automated verification

| Area | Command | Result |
|---|---|---|
| Backend unit tests | `npm test -- --runInBand` from `backend/` | Passed: 2 suites, 11 tests. |
| PostgreSQL integration | `npm run test:e2e -- --runInBand` from `backend/`, with process-only `DATABASE_URL` pointed at the isolated test instance on `127.0.0.1:55432` (credentials omitted) | Passed: 1 suite, 1 end-to-end flow. Covers customer registration/login, seeded-admin login, role enforcement, booking price snapshot, cancellation and seat restoration. |
| Backend production build | `npm run build` from `backend/` | Passed (`nest build`). |
| Frontend tests | `npm test` from `frontend/` | Passed: 1 file, 1 test. The command needed elevated filesystem access because sandboxed esbuild could not read a parent directory. |
| Frontend production build | `npm run build` from `frontend/` | Passed: TypeScript and Vite; 1,579 modules transformed. Needed the same elevated filesystem access. |
| Prisma schema | `npx prisma validate` from `backend/` | Passed: schema is valid. |
| Migration status | `npx prisma migrate status` from `backend/`, with the process-only test `DATABASE_URL` override (credentials omitted) | Passed: one migration found, schema up to date. |

The previously run frontend `npm audit` reported 6 vulnerabilities (3 moderate, 1 high, 2 critical). Its suggested automatic remediation requires a major Vitest upgrade; no dependency changes were made for this work.

The existing `backend/.env`, JWT secret, PostgreSQL service and database contents were not changed. A migration-status check without the override reached the configured port 5432 and failed with `P1000`; the final check used only the isolated test database at port 55432 and passed.

## Red-Green-Refactor evidence

Selected rule: **a cancellation request that loses the conditional status update to a concurrent cancellation must return the same idempotent success as a later repeat, without restoring seats twice.** The existing implementation protected seat counts but returned HTTP 400 in this race, even after the winning transaction had marked the booking `CANCELLED`.

1. **RED — `3523ea0934aff1e93d3e98cc5a602b4c36526633` (`test: cover concurrent cancellation idempotency`)** added `treats a concurrent cancellation that lost the status update as an idempotent success`. The focused command `npm test -- --runInBand src/bookings/bookings.service.spec.ts` failed: **7 passed, 1 failed**. The new assertion received a rejected promise with `BadRequestException: This booking has already been cancelled` instead of the expected idempotent response. This exercised the conditional-update-lost path; it was not a setup or syntax failure.
2. **GREEN — `62d916cbd60c6372625103730a8a1e1883390e8d` (`fix: keep racing cancellations idempotent`)** re-reads the current booking status when the conditional update affects zero rows. If the current state is already `CANCELLED`, it returns idempotent success and does not restore seats; other unexpected zero-update outcomes still fail. The focused suite then passed **8/8**, and the backend unit suite passed **11/11**.
3. **REFACTOR — `61c8cf36d407a535d8d27fc614052b24465404a9` (`refactor: centralize cancelled booking response`)** extracted the shared already-cancelled response so the sequential-repeat and lost-race paths return the same payload. The focused suite, full backend unit suite, and backend build passed again after this refactor.

These are genuine commits created in this work. They do not claim that the earlier project history followed TDD.

## Manual browser scenarios reported by the project owner

These were reported as manually verified by the owner; they are not all automated tests in this repository:

- Customer registration/login and admin login.
- Admin creates an event; duplicate event code `TEST2026` is rejected.
- Customer books two ₹499 tickets; quantity is 2, total is ₹998, and available seats decrease from 20 to 18.
- Cancellation marks the booking `CANCELLED`, restores availability from 18 to 20, and repeated cancellation does not restore seats twice.
- Booking more tickets than are available is rejected; customers are denied admin-only operations.

The named manual test event was `Test Music Festival` (`TEST2026`, ₹499, capacity 20). It was not independently inspected or removed. The integration test uses a separate generated code and cleans up its own event and customer.

## Evidence files

- Four frontend screenshots are present: events discovery, customer sign-in, event booking, and admin event management. The customer bookings list and cancelled-booking state are not pictured. See [`screenshots/README.md`](screenshots/README.md) for exact filenames and the visible-email note.
- `screenshots/api-docs.png` is also present as a genuine Swagger screenshot.
- `prompts/Ticket_System_Architecture_Advice.pdf` is present and begins with a valid `%PDF-1.3` signature. It is architecture advice, not an AI chat transcript.
- The complete unedited AI conversation export is not available in this workspace. No transcript was reconstructed or fabricated; see [`prompts/README.md`](prompts/README.md).

## Remaining test coverage

There is no dedicated automated integration test that forces simultaneous seat reservations, nor complete automated coverage for every search filter. The new cancellation-race regression is a service-level test that deterministically models the losing conditional update; the existing PostgreSQL integration flow remains sequential for cancellation.
