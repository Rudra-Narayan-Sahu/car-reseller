# AUTOZA BACKEND — IMPLEMENTATION PLAN

> **Reference:** All architectural rules, schema definitions, caching conventions, and security standards are governed by [Memory.md](file:///d:/Project-1/Backend/Memory.md).
> **Target Stack:** Node.js 22 LTS (ESM) + Express.js + TiDB Cloud (`mysql2` + `knex`) + Redis (`ioredis`) + Cloudinary + Vitest/Supertest.

---

## Phase 0: Pre-Flight Environment & Infrastructure Checklist (Blocking)

Before running migrations or starting Milestone 1 verification:
- [x] **Fix `.env` variable naming** in `Backend/.env` (keep secrets out of git):
  - Rename `HOST`, `PORT`, `USERNAME`, `PASSWORD`, `DATABASE` to `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=autoza_dev`.
  - Reserve `PORT=8080` for the Express HTTP server.
- [x] **Create dedicated TiDB schema:** Run `CREATE DATABASE IF NOT EXISTS autoza_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;` in TiDB Cloud (never use `sys`).
- [x] **Complete Cloudinary credentials:** Replace ambiguous `CLOUDINARY_API` with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
- [ ] **Add security & integration keys:** `NODE_ENV=development`, `CORS_ORIGINS=http://localhost:5173`, `JWT_ACCESS_SECRET` (64+ hex chars), `REDIS_URL`, `WHATSAPP_BUSINESS_PHONE`.
- [x] **Verify `.gitignore`:** Ensure `.env`, `.env.*` (except `.env.example`), `node_modules/`, and logs are ignored before any git commit.

---

## Milestone 1: Core Bootstrap, Config, Logging, TiDB Pool, Redis & Schema

**Goal:** Bootable Express skeleton with fail-fast env validation, TiDB SSL connection pool, graceful Redis client, health probes, and versioned database migrations + seeds.

### Deliverables
- [x] `package.json` (`"type": "module"`, scripts for `dev`, `start`, `db:bootstrap`, `migrate`, `seed`, `test`)
- [x] `.gitignore` & `.env.example`
- [x] `knexfile.js` (TiDB Cloud TLS config + UTC `SET time_zone = '+00:00'` pool hook + `test` env)
- [x] `src/config/env.js` (Zod validation; fail fast on missing/weak secrets)
- [x] `src/config/logger.js` (Pino JSON logger with `authorization`, `cookie`, `password` redaction)
- [x] `src/config/database.js`, `src/config/redis.js`, & `src/config/cloudinary.js`
- [x] `src/errors/AppError.js`, `src/errors/errorMapper.js`, `src/middlewares/errorHandler.js`
- [x] `src/middlewares/requestContext.js` (`X-Request-Id` + `pino-http`), `src/middlewares/validateRequest.js`, `src/middlewares/rateLimiters.js`, & `src/utils/*`
- [x] `src/modules/health/` (`GET /health/live`, `GET /health/ready`)
- [x] `src/app.js` & `src/server.js` (graceful `SIGTERM`/`SIGINT` draining)
- [x] `migrations/202612110001_init_schema.js` (`admins`, `admin_refresh_tokens`, `car_brands`, `car_categories`, `fuel_types`, `transmission_types`, `cars`, `car_images`, `audit_logs`, `customer_inquiries` + all composite indexes)
- [x] `seeds/` (`01_lookup_tables.js`, `02_super_admin.js`) & `scripts/bootstrap-tidb.js`
- [x] Phase 7 Optimized Repositories (`catalog.repository.js`, `cars.repository.js`, `media.repository.js`, `audit.repository.js`, `inquiries.repository.js`)

### Verification Gate
- [x] `npm run db:bootstrap`, `npm run migrate`, and `npm run seed` succeeded against TiDB `autoza_dev` (`8.0.11-TiDB-v8.5.3-serverless`).
- [ ] `GET /health/live` returns `200`, `GET /health/ready` confirms TiDB `SELECT 1` (`200`).

---

## Milestone 2: Authentication, Security, RBAC & Audit Logging

**Goal:** Production-grade Super Admin authentication with Argon2id, short-lived JWTs, rotated SHA-256 refresh cookies, reuse detection, CSRF origin guard, rate limiting, and audit trail.

### Deliverables
- [x] `src/modules/audit/` (`audit.repository.js`, `audit.service.js`)
- [x] `src/middlewares/authenticateAdmin.js` (JWT verify with explicit `HS256` alg check & `password_changed_at` check)
- [x] `src/middlewares/authorizeRole.js` (`authorizeRole('SUPER_ADMIN')`)
- [x] `src/middlewares/csrfOriginGuard.js` (`Origin` allowlist + `X-Requested-With` check)
- [x] `src/middlewares/rateLimiters.js` (Redis-backed limiters for public, login, and inquiry routes with in-memory fallback)
- [x] `src/middlewares/validateRequest.js` (Zod body/query/params parser)
- [x] `src/modules/auth/` (`auth.schema.js`, `auth.repository.js`, `auth.service.js`, `auth.controller.js`, `auth.routes.js`):
  - `POST /api/v1/admin/auth/login` (account lockout after 5 failures + audit log)
  - `POST /api/v1/admin/auth/refresh` (rotation + `token_family_id` reuse detection)
  - `POST /api/v1/admin/auth/logout` (revoke token family + clear cookie)
  - `POST /api/v1/admin/auth/change-password` (Argon2id re-hash + revoke all active sessions)
  - `GET /api/v1/admin/auth/me` (authenticated admin session hydration)
- [x] `scripts/reset-admin-password.js` (safe CLI recovery for single-admin lockout)

### Verification Gate
- [x] Unit & integration tests prove login, refresh rotation, reuse-detection family revocation, lockout (`423`), CSRF origin/`X-Requested-With` guards (`403`), RBAC `401`/`403`, and password-change session invalidation (`19/19` tests passing).

---

## Milestone 3: Admin Car CRUD, Status Lifecycle & Cloudinary Media

**Goal:** Full Super Admin vehicle inventory and multi-image management with transactional integrity and post-commit cache hooks.

### Deliverables
- [x] `src/cache/cacheKeys.js` & `src/cache/cacheManager.js` (Cache-Aside, single-flight coalescing, versioned namespaces, TiDB fallback)
- [x] `src/utils/slugify.js` & `src/utils/pagination.js`
- [x] `src/integrations/storage/` (`storageAdapter.js`, `cloudinaryStorage.js` using Base64 Data URI upload from validated memory buffer)
- [x] `src/middlewares/uploadMiddleware.js` (`multer` 5MB/10-file limits + `file-type` magic-byte check for JPEG/PNG/WEBP)
- [x] `src/modules/cars/` (Admin service/repo/routes/DTOs):
  - `POST /api/v1/admin/cars`
  - `GET /api/v1/admin/cars`
  - `GET /api/v1/admin/cars/:carId`
  - `PUT /api/v1/admin/cars/:carId`
  - `PATCH /api/v1/admin/cars/:carId/status` (Publish, Unpublish, Mark Sold, Re-open, Feature)
  - `DELETE /api/v1/admin/cars/:carId` (soft-delete/archive)
- [x] `src/modules/media/` (`media.schema.js`, `media.repository.js`, `media.service.js`, `media.controller.js`, `media.routes.js`):
  - `POST /api/v1/admin/cars/:carId/images` (compensating Cloudinary delete on DB failure)
  - `PATCH /api/v1/admin/cars/:carId/images/:imageId/primary`
  - `DELETE /api/v1/admin/images/:imageId` (auto-promote next image if primary deleted)
- [x] `scripts/cleanup-orphan-images.js`

### Verification Gate
- [x] Unit & integration tests prove CacheManager (hit/miss/coalescing/invalidation/fallback), Admin Car CRUD, publish-requires-image guard (`409`), sold auto-unfeature, compensating Cloudinary cleanup on DB failure, primary auto-promotion on delete, audit logging, and post-commit cache invalidation (`25/25` tests passing).

---

## Milestone 4: Public Catalog, Browse, Search, Detail & Caching

**Goal:** High-speed, unauthenticated customer browsing with strict DTO isolation, anti-N+1 image loading, `SOLD` detail banner support, and Redis Cache-Aside acceleration.

### Deliverables
- [x] `src/modules/catalog/` (`GET /api/v1/categories`, `GET /api/v1/brands`, `GET /api/v1/filters/metadata`, cached lookups)
- [x] Public car DTO projections in `src/modules/cars/cars.schema.js` (zero admin/internal fields)
- [x] Public endpoints in `src/modules/cars/`:
  - `GET /api/v1/cars` (budget, fuel, transmission, category, brand, year, km filters + whitelist sorting + pagination)
  - `GET /api/v1/cars/featured`
  - `GET /api/v1/cars/search` (`q` across name, model, variant, brand)
  - `GET /api/v1/cars/:carIdOrSlug` (renders `AVAILABLE` and `SOLD` banner; `404` for `DRAFT`/`ARCHIVED`)
  - `GET /api/v1/cars/:carId/similar` (same category, $\pm 25\%$ price)

### Verification Gate
- [x] Integration tests confirm public listings strictly exclude `DRAFT`, `ARCHIVED`, and `SOLD` cars; direct detail URL works for `SOLD` and returns `404` for `DRAFT`/`ARCHIVED`; cache `MISS` $\rightarrow$ `HIT` and post-commit invalidation verified; Redis outage serves `200` (`BYPASS`) from repository (`29/29` tests passing).

---

## Milestone 5: Recommendations, Dashboard, Hybrid WhatsApp & OpenAPI

**Goal:** Complete business features—weighted recommendation engine, admin KPIs, hybrid WhatsApp inquiry logging, and interactive OpenAPI documentation.

### Deliverables
- [x] `src/modules/recommendations/` (`GET /api/v1/recommendations` — configurable 40/25/20/15 weights, partial budget match, missing preference normalization, no-match fallback, cached pool)
- [x] `src/modules/dashboard/` (`GET /api/v1/admin/dashboard` — total/available/sold/draft counts, recent additions/updates, inquiry stats, isolated `admin` cache namespace)
- [x] `src/integrations/whatsapp/whatsappAdapter.js` & `src/modules/inquiries/`:
  - `POST /api/v1/inquiries/whatsapp` (verifies `PUBLISHED + AVAILABLE`, logs `customer_inquiries`, returns prefilled `wa.me` link)
  - `GET /api/v1/admin/inquiries`
- [x] `src/docs/openapi.js` + `GET /api/v1/docs` & `GET /api/v1/openapi.json` (Swagger UI generated from Zod v4 schemas)

### Verification Gate
- [x] Unit & integration tests pass all recommendation scoring/fallback branches, WhatsApp `409`/`404` & phone masking, admin dashboard isolated cache & invalidation, and OpenAPI/Swagger UI rendering (`38/38` tests passing).

---

## Milestone 6: Full Test Suite, Load Check & Docker Readiness

**Goal:** Verify production readiness across security, concurrency, containerization, and performance.

### Deliverables
- [ ] Complete `tests/unit/` and `tests/integration/` suite across all 12 required categories (Unit, Repo, Integration, Auth, RBAC, Cache Hit/Miss, Cache Invalidation, CRUD, Recommendations, File Upload, Security, Load)
- [ ] `Dockerfile` (multi-stage `node:22-bookworm-slim`, non-root `node` user, healthcheck)
- [ ] `docker-compose.yml` (local MySQL 8 + Redis 7 dev environment)
- [ ] `autocannon` smoke benchmark on `GET /api/v1/cars`

### Verification Gate
- 100% of Vitest unit & integration tests pass against isolated `autoza_test` DB & test Redis.
- Docker image builds cleanly and passes `/health/live` & `/health/ready`.

---

## Cross-Cutting Risks & Definition of Done
- **Risks:** `.env` misconfiguration (`sys` schema, `PORT=4000` collision, incomplete Cloudinary keys), TiDB TLS certificate verification in Docker, Redis unavailability during traffic spikes, orphaned Cloudinary assets on failed DB commits.
- **Definition of Done (Every Milestone):** Clean ESLint/formatting, zero secrets in code/logs, parameterized SQL only, post-commit cache invalidation verified, and automated tests passing without skipped assertions.
