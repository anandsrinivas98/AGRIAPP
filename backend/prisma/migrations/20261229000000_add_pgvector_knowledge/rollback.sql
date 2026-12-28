-- Rollback for additive pgvector knowledge store.
-- Leaves the pgvector extension installed safely in case other features depend on it.
DROP TABLE IF EXISTS "public"."knowledge_vectors";
