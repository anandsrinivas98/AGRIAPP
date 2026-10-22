# Security Fix TODO Plan

## P0 — Critical / Immediate
*None identified during static audit.*

---

## P1 — High Priority

### SEC-001 — Enforce Authentication Middleware on V1 Domain Routes
- **Severity**: HIGH
- **Files**: `backend/src/api/v1/index.ts`, `backend/src/api/v1/farm/routes.ts`, `backend/src/api/v1/planning/routes.ts`
- **Problem**: V1 domain routes omit uniform `authenticate` middleware, creating potential unauthorized access paths.
- **Evidence**: `router.use('/farm', farmRoutes)` mounted in `api/v1/index.ts` without authentication wrapper.
- **Impact**: IDOR / unauthorized read/write access to farm plots and calendars.
- **Recommended fix**: Wrap sub-routers in `authenticate` middleware in `src/api/v1/index.ts`.
- **Dependencies**: `backend/src/middleware/auth.ts`
- **Testing required**: `npm test` and Supertest API tests for unauthenticated 401 response on `/api/v1/farm/*`.
- **Risk of changing this**: Low; ensures parity with legacy `/api/` routes.

### SEC-002 — Redis-Backed Distributed Rate Limiter
- **Severity**: HIGH
- **Files**: `backend/src/middleware/rateLimiter.ts`
- **Problem**: In-memory rate limiting does not share state across multiple server nodes.
- **Evidence**: `rateLimit({ windowMs: 15 * 60 * 1000, max: 10 })` using default MemoryStore.
- **Impact**: Brute-force protection bypassed in clustered deployments.
- **Recommended fix**: Integrate `rate-limit-redis` with `cacheService`.
- **Dependencies**: `rate-limit-redis`, `ioredis` / `redis` client.
- **Testing required**: Test rate limiter under concurrent requests.
- **Risk of changing this**: Low; falls back to MemoryStore if Redis unavailable.

### SEC-003 — Multi-Tenant Isolation in Document RAG Service
- **Severity**: HIGH
- **Files**: `backend/src/services/documentService.ts`
- **Problem**: RAG document chunk cache keys do not include `userId`.
- **Evidence**: `this.memoryStore.get(sessionId)` in `documentService.ts`.
- **Impact**: Document context leakage across users in AI chat.
- **Recommended fix**: Namespace cache key as `userId:sessionId:docHash`.
- **Dependencies**: `backend/src/middleware/auth.ts`
- **Testing required**: Unit test document ingestion across two different user IDs.
- **Risk of changing this**: Low.

---

## P2 — Medium Priority

### SEC-004 — Require Explicit JWT Secret in Non-Production Envs
- **Severity**: MEDIUM
- **Files**: `backend/src/config/index.ts`
- **Problem**: Fallback hardcoded JWT secret string used in non-prod.
- **Evidence**: `const jwtSecret = process.env.JWT_SECRET || 'dev-only-insecure-secret-key-change-me'`.
- **Impact**: Low-entropy JWT signing in development/staging.
- **Recommended fix**: Throw error or auto-generate crypto random key if `JWT_SECRET` is unset.
- **Dependencies**: `crypto`
- **Testing required**: Verify startup behavior with and without `JWT_SECRET`.
- **Risk of changing this**: Needs updated `.env` in local development.

### SEC-005 — Magic-Byte Verification for Uploaded Files
- **Severity**: MEDIUM
- **Files**: `backend/src/routes/disease.ts`
- **Problem**: File upload validation relies solely on extension and client `mimetype`.
- **Evidence**: `allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)`.
- **Impact**: Spoofed file uploads.
- **Recommended fix**: Inspect image magic bytes using `file-type`.
- **Dependencies**: `file-type`
- **Testing required**: Upload valid image vs spoofed text file with `.jpg` extension.
- **Risk of changing this**: Low.

---

## P3 — Low / Hardening

### SEC-006 — Enforce Explicit Algorithms in `jwt.verify`
- **Severity**: LOW
- **Files**: `backend/src/middleware/auth.ts`
- **Problem**: `jwt.verify` called without explicit `{ algorithms: ['HS256'] }`.
- **Evidence**: `jwt.verify(token, config.jwt.secret)`.
- **Impact**: Defense-in-depth against algorithm confusion attacks.
- **Recommended fix**: Pass `{ algorithms: ['HS256'] }` parameter.
- **Dependencies**: `jsonwebtoken`
- **Testing required**: Verify auth middleware test suite.
- **Risk of changing this**: None.
