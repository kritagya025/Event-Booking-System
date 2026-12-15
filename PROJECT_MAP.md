# Event Booking System — Project Map

> A lightweight architecture reference. Consult this for quick orientation.
> Do **not** read the entire codebase to answer questions that this file covers.

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Language | Java | 17 |
| Framework | Spring Boot | 3.4.1 |
| Build | Maven (`pom.xml`) | Wrapper (`mvnw`) |
| Database (prod) | PostgreSQL | — |
| Database (test) | H2 (in-memory) | — |
| ORM | Spring Data JPA / Hibernate | — |
| Auth | Spring Security + JWT (jjwt 0.12.6) | — |
| API Docs | SpringDoc OpenAPI 2.7.0 | `/swagger-ui.html` |
| Caching | Spring Cache + Redis | — |
| Real-time | WebSocket (STOMP) | — |
| Email | Spring Mail + Spring Retry | — |
| Rate Limiting | Bucket4j 8.10.1 | — |
| PDF Generation | iText 8.0.5 | — |
| QR Codes | ZXing 3.5.3 | — |
| Monitoring | Spring Boot Actuator | — |
| Utility | Lombok | — |
| Frontend | Located in `frontend/` | — |

## Main Package

`com.kritagya.event_booking_system`

## Package Structure

```
src/main/java/com/kritagya/event_booking_system/
├── auth/                # Authentication controllers/DTOs
├── config/              # App configuration (JPA auditing, OpenAPI, Redis, WebSocket, data init)
├── controller/          # REST controllers (15 controllers)
├── domain/
│   └── event/           # Domain event records & post-commit listeners (BookingDomainEventListener)
├── dto/                 # Request/Response DTOs
│   └── admin/           # Admin-specific DTOs
├── entity/              # JPA entities (BaseEntity + 12 domain entities)
├── enums/               # Status & type enums (BookingStatus, PaymentStatus, Role, etc.)
├── exception/           # Custom exceptions (incl. ConflictException) & GlobalExceptionHandler
├── logging/             # Request/response logging
├── mapper/              # Entity ↔ DTO mappers (incl. CouponMapper)
├── repository/          # Spring Data JPA repositories (12 repositories)
├── scheduler/           # Scheduled tasks
├── security/            # JWT filter, SecurityConfig, Rate limiting, AuthorizationGuard
├── service/             # Service classes (16 services)
│   ├── impl/            # Service implementation helpers
│   └── pdf/             # TicketPdfRenderer (iText8 pass rendering)
├── specification/       # JPA Specification classes for dynamic queries
└── websocket/           # WebSocket configuration/handlers
```

## Domain Entities

`User`, `Event`, `Venue`, `Booking`, `Payment`, `Ticket`, `Seat`, `Review`, `Coupon`, `Waitlist`, `Wishlist`, `RefreshToken`

## Controllers

`AdminController`, `BookingController`, `CalendarController`, `CheckInController`, `CouponController`, `EventController`, `ImageController`, `PaymentController`, `ReviewController`, `SeatController`, `TicketController`, `UserController`, `VenueController`, `WaitlistController`, `WishlistController`

## Authentication Architecture

- JWT-based authentication with access + refresh tokens.
- `JwtUtil` for token generation/validation, signing key caching, and startup `@PostConstruct` security validation (validates Base64, minimum 256 bits, non-blank, and rejection of known insecure default keys).
- `JwtAuthenticationFilter` for request filtering (supporting `Authorization: Bearer` and HttpOnly session cookies).
- `CustomUserDetailsService` loads user by email.
- `SecurityConfig` defines endpoint access rules.
- Role-based authorization via `Role` enum.

## Configuration Profiles

- `application.properties` — shared/base configuration (insecure fallback removed; requires `JWT_SECRET`).
- `application-dev.properties` — development environment (uses dedicated safe dev key fallback).
- `application-prod.properties` — production environment (strictly requires `jwt.secret=${JWT_SECRET}`).
- `application-test.properties` — test environment (dedicated test key, consolidated auto-configuration exclusions).

## Frontend Architecture (`frontend/src/`)

- `App.jsx` — Top-level layout orchestration, navigation, and modal triggers
- `components/` — Feature UIs plus modular packages:
  - `home/` — `HeroSection`, `CreatorArcadeBar`, `ToyboxFeaturesSection`, `ExploreCatalogSection`, `Footer`
  - `checkout/` — Multi-step checkout wizard (`SeatSelectionStep`, `BookingReviewStep`, `PaymentDetailsStep`, `OrderConfirmationStep`) orchestrated by `SeatMapModal.jsx`
  - `common/` — Shared UI feedback (`ToastContainer`)
- `hooks/` — `useEventCatalog` (filter/load/search/wishlist state), `useToasts`
- `services/` — `api` (`ApiError`, single-flight 401 refresh), `eventsApi`, `bookingsApi`, `currency`, `websocket`
- `utils/` — `eventUtils`, `seatUtils`
- `data/` — `mockEvents` fallback catalog and regional hubs

## Testing

- Test root: `src/test/java/com/kritagya/event_booking_system/`
- Controller tests, service tests, repository tests, security tests (including `JwtSecretValidationTest` for startup validation).
- **Run specific test**: `./mvnw test -Dtest=ClassName`
- **Run all tests**: `./mvnw test`
- **Run tests in a package**: `./mvnw test -Dtest="com.kritagya.event_booking_system.service.*"`

## API Documentation

- Swagger UI: `/swagger-ui.html`
- OpenAPI spec configured in `OpenApiConfig.java`

## Key Architectural Decisions

- Layered architecture: Controller → Service → Repository with dedicated mapper classes.
- Separate Request/Response DTOs (never expose entities directly).
- Dedicated `TicketPdfRenderer` in `service/pdf/` isolating iText8 PDF layout from `TicketService`.
- Decoupled booking post-commit side effects (`EmailService`, `WaitlistService`, `SeatUpdatePublisher`) via Spring domain events (`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`).
- Deterministic ascending seat-ID pessimistic write locking (`ORDER BY s.id ASC`) to prevent deadlocks, keeping outer-join fetches separate from `FOR UPDATE` queries.
- Aggregated JPQL/DB queries and read-only transactions (`@Transactional(readOnly = true)`) eliminating N+1 analytics and dashboard full-table scans.
- Centralized ownership validation via `AuthorizationGuard`, `ConflictException` (`409 CONFLICT`), and SQL-sanitized `DataIntegrityViolationException` handling in `GlobalExceptionHandler`.
- Rate limiting via Bucket4j filter and `Permissions-Policy` via `StaticHeadersWriter`.
- Request logging filter.

---

> **Maintenance**: Update this file only when significant structural changes occur (new modules, technology changes, architecture decisions). Do not update for routine feature additions.

