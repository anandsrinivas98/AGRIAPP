-- Additive migration: Supabase pgvector knowledge store replacing ChromaDB Cloud.
-- Does NOT modify or drop any existing table or column.
-- Includes mandatory Supabase Row Level Security (RLS) per AGENTS.md.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "public"."knowledge_vectors" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'text',
    "category" TEXT,
    "user_id" TEXT,
    "filename" TEXT,
    "embedding_model" TEXT NOT NULL DEFAULT 'gemini-embedding-001',
    "embedding" vector(768) NOT NULL,
    "metadata" JSONB DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "knowledge_vectors_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "knowledge_vectors_category_idx"
    ON "public"."knowledge_vectors" ("category");

CREATE INDEX IF NOT EXISTS "knowledge_vectors_user_id_idx"
    ON "public"."knowledge_vectors" ("user_id");

CREATE INDEX IF NOT EXISTS "knowledge_vectors_embedding_hnsw_idx"
    ON "public"."knowledge_vectors"
    USING hnsw ("embedding" vector_cosine_ops);

-- Enforce Supabase RLS per AGENTS.md
ALTER TABLE "public"."knowledge_vectors" ENABLE ROW LEVEL SECURITY;
