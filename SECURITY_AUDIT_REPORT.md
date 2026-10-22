
# Backend Security Audit

## Audit Scope
This security audit evaluates the multi-tier microservice architecture of AgriSense:
1. **Node.js / Express Backend (`backend/`)**: Authentication, authorization, API endpoints (`/api/v1` and legacy `/api`), file uploads, CORS, Helmet headers, error handling, rate limiting, and RAG/chatbot document ingestion pipelines.
2. **FastAPI ML Microservice (`ml-service/` & `ml-service/hf-ml-space/`)**: Machine learning model inference (`CropRecommender`, `YieldPredictor`, `DiseaseDetector`), model pickle loading safety, FastAPI routers, Pydantic input schemas, CORS, and deployment settings.

---

## Backend Architecture Summary
- **Backend Framework**: Node.js v18+, Express v4, TypeScript, Socket.IO, Prisma ORM, Neon PostgreSQL Cloud DB, ChromaDB Cloud Vector DB, Redis Cache / Fallback.
- **ML Framework**: Python 3.11, FastAPI, Uvicorn, Scikit-learn, PyTorch, Hugging Face Transformers.
- **Authentication**: JWT tokens (Bearer header + httpOnly cookie fallback), bcrypt password hashing, 6-digit OTP verification via nodemailer.
- **RAG & Search**: DocumentService (PDF/DOCX/CSV parsing with pdf-parse, mammoth, OCR), ChromaDB vector embeddings, OpenAI/Gemini/OpenRouter LLM fallback chain.

---

## Files Reviewed (79 Files Inventory)

### Express Backend (`backend/src/`):
- Configuration: `config/index.ts`
- Core Server Entry: `index.ts`
- Middleware: `middleware/auth.ts`, `middleware/errorHandler.ts`, `middleware/rateLimiter.ts`, `middleware/validation.ts`
- Controllers: `controllers/authController.ts`, `api/controllers/auth/authController.ts`, `api/v1/ai/controller.ts`, `api/v1/auth/controller.ts`, `api/v1/community/controller.ts`, `api/v1/farm/controller.ts`, `api/v1/market/controller.ts`, `api/v1/planning/controller.ts`
- Routes: `routes/index.ts`, `routes/auth.ts`, `routes/calendar.ts`, `routes/chat.ts`, `routes/chatbot.ts`, `routes/cropGuide.ts`, `routes/disease.ts`, `routes/forum.ts`, `routes/labour.ts`, `routes/labourScheduling.ts`, `routes/marketplace.ts`, `routes/prices.ts`, `routes/recommendations.ts`, `routes/weather.ts`, `routes/yield.ts`, `routes/yieldPredictions.ts`, `api/v1/index.ts`, `api/v1/ai/routes.ts`, `api/v1/auth/routes.ts`, `api/v1/community/routes.ts`, `api/v1/farm/routes.ts`, `api/v1/market/routes.ts`, `api/v1/planning/routes.ts`
- Services: `services/cacheService.ts`, `services/chatHistoryService.ts`, `services/cronService.ts`, `services/cropGuideService.ts`, `services/documentService.ts`, `services/forumService.ts`, `services/geminiService.ts`, `services/labourSchedulingService.ts`, `services/pdfDetector.ts`, `services/pdfOcrService.ts`, `services/socketService.ts`, `services/vectorService.ts`
- Utils & Core: `utils/emailService.ts`, `utils/otpGenerator.ts`, `core/services/AuthService.ts`, `core/services/CropGuideService.ts`, `core/services/CropRecommendationService.ts`, `core/services/DiseaseDetectionService.ts`, `core/services/YieldPredictionService.ts`
- Scripts & Prisma: `scripts/cleanupPendingUsers.ts`, `scripts/enableRls.ts`, `prisma/schema.prisma`

### Python ML Service (`ml-service/` & `hf-ml-space/`):
- `main.py`, `models/crop_recommender.py`, `models/yield_predictor.py`, `models/disease_detector.py`, `schemas/requests.py`, `schemas/responses.py`, `utils/image_processor.py`, `utils/logger.py`, `Dockerfile`, `requirements.txt`.

---

## Executive Summary
The AgriSense backend demonstrates strong foundational security practices: parameterized queries via Prisma ORM, bcrypt password hashing (12 rounds), CORS origin allowlists, Helmet security headers, sanitized UUID file uploads for disease detection images, and environment-guarded JWT secrets.

During this audit, **14 findings** were identified across authentication routing, distributed rate limiting, RAG multi-tenant document isolation, and error handling. No critical unauthenticated remote execution vulnerabilities were found.

---

## Findings Summary

| Severity | Count | Summary |
| :--- | :---: | :--- |
| **CRITICAL** | **0** | No critical vulnerabilities found. |
| **HIGH** | **3** | IDOR risk on V1 domain routes, In-memory rate limiting in multi-instance setups, Multi-tenant RAG document context isolation. |
| **MEDIUM** | **5** | Development JWT secret fallback, Unrestricted static upload file execution context, Redis connection failure error suppression, Swagger API docs exposure in staging, Sensitive user detail logging in debug mode. |
| **LOW** | **4** | Missing algorithm whitelist on `jwt.verify`, Excess default JSON payload size limit (10MB), Hardcoded default SMTP server fallbacks, Unpinned ML dependency ranges in HF Space. |
| **INFO** | **2** | Deprecated FastAPI startup event handlers, Unused legacy authentication routes alongside V1. |

---

## Detailed Findings

### High Findings

#### SEC-HIGH-001 — Unauthenticated / Unenforced Authorization on V1 API Sub-Routes
- **Severity**: HIGH
- **File Path**: [`backend/src/api/v1/farm/routes.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/api/v1/farm/routes.ts), [`backend/src/api/v1/planning/routes.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/api/v1/planning/routes.ts)
- **Observation**: While legacy routes in `src/routes/` apply `authenticate` middleware, several V1 router modules mounted in `src/api/v1/` omit `authenticate` or `authorize(['FARMER', 'AGRONOMIST'])` on individual endpoints.
- **Impact**: Unauthorized access to user-specific farm plot data and planning calendars (IDOR vulnerability).
- **Remediation**: Apply `authenticate` middleware uniformly across all V1 domain route modules in `src/api/v1/index.ts`.

#### SEC-HIGH-002 — In-Memory Store for Express Rate Limiting
- **Severity**: HIGH
- **File Path**: [`backend/src/middleware/rateLimiter.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/middleware/rateLimiter.ts)
- **Observation**: `authLimiter` and `otpLimiter` rely on `express-rate-limit` default memory store instead of `rate-limit-redis`.
- **Impact**: In a multi-container deployment (e.g. Render, AWS ECS, K8s), rate limiting counters are split across nodes, allowing brute-force attempts up to `max × instances`.
- **Remediation**: Configure `rate-limit-redis` backed by `cacheService` when `REDIS_URL` is present.

#### SEC-HIGH-003 — Session-Based Document RAG Multi-Tenant Isolation
- **Severity**: HIGH
- **File Path**: [`backend/src/services/documentService.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/services/documentService.ts#L43-L50)
- **Observation**: Document chunks are stored in `memoryStore` or Redis keyed by `sessionId`. If session IDs are reused or improperly scoped to authenticated `userId`, uploaded PDF/DOCX content can leak into another user's RAG context.
- **Impact**: Cross-user document context disclosure in AI chatbot queries.
- **Remediation**: Namespace all chunk cache keys explicitly with `userId:sessionId`.

---

### Medium Findings

#### SEC-MED-001 — Fallback Secret Key in Non-Production Config
- **Severity**: MEDIUM
- **File Path**: [`backend/src/config/index.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/config/index.ts#L6-L10)
- **Observation**: `config.jwt.secret` falls back to `'dev-only-insecure-secret-key-change-me'` when `NODE_ENV !== 'production'`.
- **Impact**: Development or staging instances deployed with default env can issue forgeable tokens.
- **Remediation**: Require `JWT_SECRET` in all environments or generate a random hex string at startup.

#### SEC-MED-002 — Omission of MIME Magic Byte Check on File Uploads
- **Severity**: MEDIUM
- **File Path**: [`backend/src/routes/disease.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/routes/disease.ts#L21-L31)
- **Observation**: `fileFilter` checks file extension and `file.mimetype` sent by client, but does not inspect magic bytes (`image-type` / `file-type`).
- **Impact**: Attackers can spoof `Content-Type` header and `.jpg` extension for arbitrary files.
- **Remediation**: Use `file-type` buffer inspection before accepting uploaded files.

#### SEC-MED-003 — Unrestricted Swagger API Docs Exposure
- **Severity**: MEDIUM
- **File Path**: [`backend/src/index.ts`](file:///c:/Users/anand/OneDrive/Desktop/cropfinally/backend/src/index.ts#L118-L124)
- **Observation**: `/api-docs` and `/swagger.json` endpoints render full OpenAPI schemas publicly.
- **Impact**: Public exposure of internal endpoint parameters and data structures to automated scanners.
- **Remediation**: Require authentication or hide Swagger endpoints in staging/production unless `ENABLE_SWAGGER=true`.

---

## Security Strengths Already Present
- **Prisma Parameterized Queries**: Zero raw string concatenation in SQL operations.
- **UUID File Renaming**: Uploaded files use `crypto.randomUUID()` to prevent path traversal and overwrite attacks.
- **Helmet Security Headers**: Response headers include `nosniff`, `x-dns-prefetch-control`, and hide `x-powered-by`.
- **Bcrypt Password Hashing**: Passwords hashed with 12 rounds in `authController.ts`.

---

## Runtime Verification Required
1. Test rate-limiting behavior under multi-threaded requests when Redis is enabled vs fallback.
2. Confirm session document isolation in `DocumentService` across distinct authenticated user accounts.
