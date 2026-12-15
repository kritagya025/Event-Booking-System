# Project State — Working Memory

> Lightweight tracker for current development context.
> Update only when a meaningful change occurs — not after every minor edit.
> Never read the entire project to populate this file.

## Current Development Focus

- Full-stack architectural refactoring, concurrency safety, query optimization, and frontend modularization completed.
- Documentation synchronization and full-suite verification.

## Recently Modified Modules

| Date | Module/File | Change Summary |
|------|-------------|----------------|
| 2026-12-15 | `PROJECT_MAP.md`, `.agents/PROJECT_STATE.md` | Synchronized architecture map and working state with decoupled backend packages and modularized frontend structure. |
| 2026-12-15 | `frontend/src/components/*` | Cleared all 30 remaining `oxlint` warnings across components (`Navbar`, `FastDesignStudio`, `MyBookings`, modals, dashboards) and removed dead `onOpenIntro` prop plumbing. |
| 2026-12-15 | `frontend/src/components/SeatMapModal.jsx`, `components/checkout/*`, `utils/seatUtils.js` | Split 1,626-line checkout modal into `SeatSelectionStep`, `BookingReviewStep`, `PaymentDetailsStep`, `OrderConfirmationStep`, and shared `seatUtils`. |
| 2026-12-15 | `frontend/src/App.jsx`, `hooks/*`, `components/home/*`, `components/common/ToastContainer.jsx` | Extracted `useEventCatalog`, `useToasts`, `ToastContainer`, and home section components (`HeroSection`, `CreatorArcadeBar`, `ToyboxFeaturesSection`, `ExploreCatalogSection`, `Footer`). |
| 2026-12-15 | `frontend/src/services/*`, `utils/eventUtils.js`, `data/mockEvents.js` | Added single-flight 401 refresh and `ApiError` in `api.js`, extracted domain API wrappers and shared event utilities/data, removed dead `IntroSplashScreen.jsx`. |
| 2026-12-15 | `security/AuthorizationGuard.java`, `mapper/CouponMapper.java`, `exception/ConflictException.java`, `exception/GlobalExceptionHandler.java`, `security/SecurityConfig.java` | Centralized ownership guards, extracted `CouponMapper`, mapped `409 CONFLICT` / SQL-sanitized `DataIntegrityViolationException`, and replaced deprecated headers API with `StaticHeadersWriter`. |
| 2026-12-15 | `service/EventService.java`, `service/AdminService.java`, `repository/{Booking,Event}Repository.java` | Eliminated N+1 trending/popular queries and dashboard full-table heap scans using aggregated JPQL queries and read-only transactions. |
| 2026-12-15 | `domain/event/*`, `service/BookingService.java` | Decoupled booking confirmation emails, waitlist promotion, and WebSocket broadcasts via `BookingCreatedEvent`/`BookingCancelledEvent` and `@TransactionalEventListener(AFTER_COMMIT)`. |
| 2026-12-15 | `service/BookingService.java`, `service/SeatService.java`, `repository/SeatRepository.java`, `repository/BookingRepository.java` | Enforced deterministic ascending seat-ID pessimistic write locking (`ORDER BY s.id ASC`), duplicate seat guard, event locking on cancellation, and separated outer-join fetches from `FOR UPDATE`. |
| 2026-12-15 | `service/pdf/TicketPdfRenderer.java`, `service/TicketService.java` | Extracted iText8 PDF ticket rendering into dedicated `TicketPdfRenderer` and deduplicated ticket validation/check-in helpers. |
| 2026-11-13 | `security/SecurityConfig.java` | Configured standard HTTP security response headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`). |

## Important Implementation Decisions

1. **Post-Commit Domain Events**: Side effects (`EmailService`, `WaitlistService`, `SeatUpdatePublisher`) execute via `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)` so external I/O and broadcasts only fire after database commits.
2. **Deadlock-Safe Pessimistic Seat Locking**: Seat lock queries lock rows deterministically ordered by ascending seat ID (`ORDER BY s.id ASC`) without outer joins, avoiding PostgreSQL `FOR UPDATE` outer-join errors and lock inversion deadlocks.
3. **Resilient Single-Flight Auth Refresh**: Frontend `apiFetch` deduplicates concurrent 401 refresh requests via a single-flight promise and parses stored user JSON safely.
4. **Fail-Fast Production Startup**: `JwtUtil` executes `@PostConstruct` validation on startup (`IllegalStateException` if `JWT_SECRET` is missing, blank, weak, or matches insecure default).
5. **Strict Profile Separation**: Production (`SPRING_PROFILES_ACTIVE=prod`) strictly requires external environment variables isolated from `application-dev.properties`.

## Known Unresolved Issues

- None currently active (`.\mvnw.cmd test` completes cleanly without context initialization stalls).

## Last Successful Verification

- Full Backend Test Suite (`.\mvnw.cmd test`): 198/198 tests passed (0 failures, 0 errors, 0 skipped) in ~75s.
- Frontend lint (`npm run lint --prefix frontend` / `oxlint`): 0 warnings, 0 errors across 55 files.
- Frontend production build (`npm run build --prefix frontend` / `vite build`): succeeded cleanly (1893 modules transformed).
