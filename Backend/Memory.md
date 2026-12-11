# AUTOZA BACKEND — ARCHITECTURAL MEMORY & ENGINEERING GUIDANCE

> **Purpose:** Authoritative architectural reference and engineering guardrails for building, maintaining, and extending the **Autoza** used-car reselling backend. Always consult this file before modifying schemas, APIs, caching, auth, or infrastructure.

---

## 1. Confirmed Product & Stack Decisions

| Dimension | Locked Decision | Notes |
| :--- | :--- | :--- |
| **Frontend** | React | Consumes REST `/api/v1` JSON + `HttpOnly` refresh cookies for Admin |
| **Backend** | Node.js 22 LTS + Express.js (JavaScript ESM) | Modular monolith; no TypeScript build step unless added later |
| **Database** | TiDB Cloud (MySQL 8 compatible, ~5 GiB budget) | `mysql2/promise` + `knex` (query builder & migrations) |
| **Cache & Rate Limit** | Redis (`ioredis`) | Cache-Aside + distributed `rate-limit-redis` + graceful TiDB fallback |
| **Image Storage** | Cloudinary (`StorageAdapter` interface) | Zero binary blobs in TiDB; automatic CDN + `f_auto,q_auto` |
| **WhatsApp (v1)** | Hybrid: Click-to-Chat (`wa.me`) + TiDB `customer_inquiries` logging | Behind `WhatsAppAdapter` ready for future Cloud API webhooks |
| **Scale Envelope** | <1,000 MAU, <500 listings, 1 Super Admin | Optimize for clarity, security, low cost, and clean modularity |
| **Sold Car Visibility** | Public detail URL (`GET /api/v1/cars/:carIdOrSlug`) stays viewable with `SOLD` status/banner | Browse, featured, search, filter, and recommendations strictly exclude `SOLD`; `DRAFT` & `ARCHIVED` always return `404` publicly |

---

## 2. Authoritative Express.js Technology Stack

- **HTTP Framework:** `express` (v5.x native async error propagation + `asyncHandler` safety wrapper)
- **Security & HTTP Middleware:** `helmet`, `cors`, `cookie-parser`, `compression`, `express-rate-limit`, `rate-limit-redis`
- **Validation & DTOs:** `zod` (request validation + strict public/admin response projection)
- **Database & Migrations:** `mysql2/promise` + `knex` (explicit UTC pool, TLS, parameterized queries, SQL/JS migrations)
- **Caching:** `ioredis` (TLS `rediss://`, short command timeout for non-blocking fallback)
- **Authentication & Crypto:** `argon2` (Argon2id password hashing), `jose` (JWT `HS256`), Node `crypto` (`SHA-256` refresh token hashing)
- **Uploads:** `multer` (`memoryStorage`, max 5 MB/file, max 10 files/req) + `file-type` (binary magic-byte verification)
- **External Integrations:** `cloudinary` SDK (`CloudinaryStorageAdapter` converts validated in-memory `Buffer` to Base64 Data URI `data:<mime>;base64,...` for `cloudinary.uploader.upload`, storing **only** `secure_url` + `public_id` in TiDB `car_images`)
- **Logging & Docs:** `pino` + `pino-http` (correlation `X-Request-Id` + secret redaction), `@asteasolutions/zod-to-openapi` + `swagger-ui-express`
- **Testing:** `vitest` + `supertest` (isolated test DB + test Redis prefix + mocked external APIs)

---

## 3. Non-Negotiable Engineering & Security Guardrails

1. **Unidirectional Layering (No Fat Routes):**
   `Routes -> Validation (Zod) -> Controllers -> Services -> Repositories / External Adapters`
   - **Routes/Controllers** must never run SQL, touch Redis directly, or hold business logic.
   - **Services** own business rules, `db.transaction(...)` boundaries, `audit_logs` writes, and post-commit cache invalidation.
   - **Repositories** take `(executor)` (`trx || db`), run parameterized SQL, and never throw HTTP errors or touch Redis.
2. **Transaction & Post-Commit Cache Invalidation Rule:**
   - Never invalidate Redis *inside* an uncommitted transaction.
   - Commit TiDB transaction first, then invoke `cacheManager.invalidateCarMutation(...)`.
   - Use `SELECT ... FOR UPDATE` inside transactions for state transitions (mark sold, toggle primary image, refresh token rotation).
3. **Public vs. Admin Data Isolation:**
   - Public endpoints must use `PublicCarDTO`—never expose `created_by_admin_id`, `deleted_at`, internal audit rows, or `DRAFT`/`ARCHIVED` listings.
   - Never store admin drafts, tokens, or dashboard KPIs in public Redis namespaces.
4. **TiDB Cloud Compatibility Rules:**
   - **No SQL triggers, stored procedures, or events** (TiDB does not support triggers). Enforce primary-image uniqueness and audit logging in service transactions.
   - **No MySQL `FULLTEXT` index reliance** across standard TiDB tiers; use bounded `LIKE` / prefix patterns (fast at <500 cars; scale to Meilisearch/Typesense later).
   - **Use `DATETIME(3)` in UTC** (`timezone: 'Z'` + `SET time_zone = '+00:00'` on pool init) instead of `TIMESTAMP`.
   - **Non-monotonic `AUTO_INCREMENT`:** TiDB caches ID ranges per node. Always sort chronologically by `published_at DESC, id DESC` (use `id` only as a tie-breaker).
   - **Always enable TLS/SSL** for TiDB Cloud connections (`port 4000`, `minVersion: 'TLSv1.2'`).
5. **Security & Error Hygiene:**
   - Never store plaintext passwords or plaintext refresh tokens (`SHA-256` hash in `admin_refresh_tokens`).
   - Refresh token rotation includes **family reuse detection**: replay of a revoked token revokes the entire `token_family_id`.
   - Cookie auth endpoints (`/admin/auth/refresh`, `/admin/auth/logout`) require CSRF `Origin` allowlist + `X-Requested-With` header verification.
   - Never expose stack traces, SQL queries, or internal errors in production responses (`500` returns generic `"Internal server error"` + `requestId`).
   - Never commit `.env` or write real secrets into documentation or logs.

---

## 4. Environment Configuration Guidance (`.env` Alignment)

Avoid key collisions and system-schema usage:
- **Reserve `PORT=8080`** for the Express HTTP server; prefix all TiDB settings as `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
- **Do not use `DATABASE=sys`**: create and point `DB_NAME` to a dedicated schema (e.g., `autoza_dev` / `autoza_prod`).
- **Cloudinary requires all 3 keys**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (a single `CLOUDINARY_API` key is insufficient for upload/delete signing).
- **Required Security & Integration keys**: `NODE_ENV`, `CORS_ORIGINS`, `JWT_ACCESS_SECRET` (min 64 hex chars), `JWT_ACCESS_EXPIRES_IN=15m`, `REFRESH_TOKEN_TTL_DAYS=7`, `REDIS_URL`, `WHATSAPP_BUSINESS_PHONE`.

---

## 5. System & Database Architecture Reference

### System Context
```mermaid
flowchart TB
    CustWeb["Customer Web App (React)"] -->|"HTTPS REST"| API["Express.js Modular Monolith"]
    AdminWeb["Super Admin Dashboard (React)"] -->|"HTTPS REST + HttpOnly Cookie"| API
    CustWeb -.->|"CDN Images"| Cloudinary["Cloudinary"]
    CustWeb -.->|"Click-to-Chat"| WhatsApp["WhatsApp"]

    API -->|"Parameterized SQL (TLS)"| TiDB[("TiDB Cloud")]
    API -->|"Cache-Aside + Rate Limit"| Redis[("Redis (ioredis)")]
    API -->|"Upload / Destroy"| Cloudinary
```

### Entity-Relationship Diagram (3NF)
```mermaid
erDiagram
    ADMINS ||--o{ ADMIN_REFRESH_TOKENS : "owns"
    ADMINS ||--o{ CARS : "creates"
    ADMINS ||--o{ AUDIT_LOGS : "performs"
    CAR_BRANDS ||--o{ CARS : "classifies"
    CAR_CATEGORIES ||--o{ CARS : "categorizes"
    FUEL_TYPES ||--o{ CARS : "powers"
    TRANSMISSION_TYPES ||--o{ CARS : "equips"
    CARS ||--o{ CAR_IMAGES : "has"
    CARS ||--o{ CUSTOMER_INQUIRIES : "receives"
```

### Core Tables & Constraints
1. **`admins`**: `id`, `email (UQ)`, `full_name`, `password_hash`, `role ('SUPER_ADMIN')`, `is_active`, `failed_login_attempts`, `locked_until`, `last_login_at`, `password_changed_at`, `created_at`, `updated_at`.
2. **`admin_refresh_tokens`**: `id`, `admin_id (FK CASCADE)`, `token_hash (CHAR 64 UQ)`, `token_family_id (CHAR 36)`, `user_agent`, `ip_address`, `expires_at`, `revoked_at`, `replaced_by_token_id`, `created_at`.
3. **`car_brands`**: `id`, `name (UQ)`, `slug (UQ)`, `logo_url`, `is_active`, `created_at`, `updated_at`.
4. **`car_categories`**: `id`, `name (UQ)`, `slug (UQ)`, `display_order`, `is_active`, `created_at`, `updated_at`.
5. **`fuel_types`**: `id (TINYINT)`, `code (UQ)`, `name (UQ)` — Petrol, Diesel, CNG, Electric, Hybrid.
6. **`transmission_types`**: `id (TINYINT)`, `code (UQ)`, `name (UQ)` — Manual, Automatic, AMT, CVT, DCT.
7. **`cars`**:
   - FKs (`ON DELETE RESTRICT`): `brand_id`, `category_id`, `fuel_type_id`, `transmission_type_id`, `created_by_admin_id`.
   - Core: `slug (UQ)`, `name`, `model`, `variant`, `manufacturing_year`, `registration_year`, `mileage_kmpl`, `engine_cc`, `kilometers_driven`, `selling_price DECIMAL(12,2)`, `is_negotiable`, `color`, `ownership_count`, `registration_state`, `registration_city`, `description TEXT`.
   - Lifecycle: `publication_status ('DRAFT'|'PUBLISHED'|'ARCHIVED')`, `availability_status ('AVAILABLE'|'SOLD')`, `is_featured`, `published_at`, `sold_at`, `created_at`, `updated_at`, `deleted_at`.
   - Key Composite Indexes:
     - `idx_cars_pub_avail_pubat (publication_status, availability_status, deleted_at, published_at, id)`
     - `idx_cars_pub_avail_featured_pubat (publication_status, availability_status, deleted_at, is_featured, published_at, id)`
     - `idx_cars_pub_avail_price (publication_status, availability_status, deleted_at, selling_price, id)`
     - `idx_cars_pub_avail_brand_price (publication_status, availability_status, deleted_at, brand_id, selling_price)`
     - `idx_cars_pub_avail_cat_trans (publication_status, availability_status, deleted_at, category_id, transmission_type_id)`
     - `idx_cars_pub_avail_fuel_price (publication_status, availability_status, deleted_at, fuel_type_id, selling_price)`
     - `idx_cars_pub_avail_year_km (publication_status, availability_status, deleted_at, manufacturing_year, kilometers_driven)`
     - `idx_cars_admin_status_updated (deleted_at, publication_status, availability_status, updated_at)`
8. **`car_images`**: `id`, `car_id (FK CASCADE)`, `storage_provider`, `storage_public_id (UQ)`, `image_url`, `width`, `height`, `file_size_bytes`, `mime_type`, `is_primary`, `display_order`, `created_at`. Index: `(car_id, is_primary, display_order)`.
9. **`audit_logs`**: `id`, `admin_id (FK RESTRICT)`, `action`, `entity_type`, `entity_id`, `changes_json (JSON)`, `ip_address`, `request_id`, `created_at`.
10. **`customer_inquiries`**: `id`, `car_id (FK SET NULL)`, `channel`, `external_message_id (UQ)`, `customer_name`, `customer_phone_masked`, `message_preview`, `status`, `created_at`.

### Anti-N+1 Query Rule
- Listing queries join the 4 lookup tables (`car_brands`, `car_categories`, `fuel_types`, `transmission_types`) and paginate `cars` first, then batch-load primary images via `WHERE car_id IN (...) AND is_primary = 1`.

---

## 6. Redis Cache-Aside & Invalidation Standard

- **Namespace Counters:** `autoza:v1:ns:cars`, `autoza:v1:ns:catalog`, `autoza:v1:ns:admin_dash`
- **Keys & TTLs:**
  - `autoza:v1:cars:list:v{ns}:{sha256}` — `300s`
  - `autoza:v1:cars:featured:v{ns}` — `600s`
  - `autoza:v1:cars:detail:{idOrSlug}` — `900s` (deleted explicitly on mutation)
  - `autoza:v1:cars:similar:{carId}:v{ns}` — `600s`
  - `autoza:v1:recs:v{ns}:{sha256}` — `300s`
  - `autoza:v1:cars:rec_pool:v{ns}` — `300s`
  - `autoza:v1:catalog:lookups:v{ns}` — `3600s`
  - `autoza:v1:admin:dashboard:v{ns}` — `60s` (admin-only)
- **Stampede & Fallback:** In-process `Map` single-flight coalescing per key + `try/catch` fallback directly to TiDB if Redis times out or disconnects.

---

## 7. API Surface & Recommendation Weights

### Public Endpoints (`/api/v1`)
- `GET /cars`, `GET /cars/featured`, `GET /cars/search`, `GET /cars/:carIdOrSlug`, `GET /cars/:carId/similar`
- `GET /categories`, `GET /brands`
- `GET /recommendations` (Weights: Budget `40`, Fuel `25`, Category `20`, Transmission `15`; +15% budget gets 60% partial credit; missing prefs redistribute denominator; zero-match returns featured/budget fallback with `isFallback: true`)
- `POST /inquiries/whatsapp` (rate-limited; verifies `PUBLISHED + AVAILABLE`, logs inquiry, returns `wa.me` link)

### Admin Endpoints (`/api/v1/admin`)
- `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/change-password`
- `GET /dashboard`
- `POST /cars`, `GET /cars`, `GET /cars/:carId`, `PUT /cars/:carId`, `PATCH /cars/:carId/status`, `DELETE /cars/:carId`
- `POST /cars/:carId/images`, `PATCH /cars/:carId/images/:imageId/primary`, `DELETE /images/:imageId`
- `GET /inquiries`

### Backend Folder Layout (`d:\Project-1\Backend`)
- `src/server.js`, `src/app.js`
- `src/config/` (`env.js`, `database.js`, `redis.js`, `cloudinary.js`, `logger.js`)
- `src/cache/` (`cacheManager.js`, `cacheKeys.js`)
- `src/errors/` (`AppError.js`, `errorMapper.js`)
- `src/middlewares/` (`requestContext.js`, `validateRequest.js`, `authenticateAdmin.js`, `authorizeRole.js`, `rateLimiters.js`, `csrfOriginGuard.js`, `uploadMiddleware.js`, `errorHandler.js`)
- `src/integrations/` (`storage/`, `whatsapp/`)
- `src/modules/` (`health/`, `auth/`, `catalog/`, `cars/`, `media/`, `recommendations/`, `inquiries/`, `dashboard/`, `audit/`)
- `src/utils/` (`asyncHandler.js`, `pagination.js`, `slugify.js`, `response.js`)
- `migrations/`, `seeds/`, `scripts/`, `tests/`
