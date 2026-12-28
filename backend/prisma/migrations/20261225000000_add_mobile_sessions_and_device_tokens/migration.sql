-- Additive migration: mobile refresh token sessions (rotation + revocation) & push device tokens
-- Does NOT modify or drop any existing table or column.
-- Includes mandatory Supabase Row Level Security (RLS) per AGENTS.md.

CREATE TABLE IF NOT EXISTS "refresh_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "platform" TEXT,
    "userAgent" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "replacedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "refresh_sessions_tokenHash_key" ON "refresh_sessions"("tokenHash");
CREATE INDEX IF NOT EXISTS "refresh_sessions_userId_idx" ON "refresh_sessions"("userId");
CREATE INDEX IF NOT EXISTS "refresh_sessions_familyId_idx" ON "refresh_sessions"("familyId");

ALTER TABLE "refresh_sessions"
    ADD CONSTRAINT "refresh_sessions_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "device_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "appVersion" TEXT,
    "locale" TEXT DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "device_tokens_token_key" ON "device_tokens"("token");
CREATE INDEX IF NOT EXISTS "device_tokens_userId_idx" ON "device_tokens"("userId");

ALTER TABLE "device_tokens"
    ADD CONSTRAINT "device_tokens_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Enforce Supabase RLS on newly created tables
ALTER TABLE "public"."refresh_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."device_tokens" ENABLE ROW LEVEL SECURITY;
