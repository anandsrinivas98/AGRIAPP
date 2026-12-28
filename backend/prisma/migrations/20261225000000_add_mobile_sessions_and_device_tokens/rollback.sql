-- Rollback script for 20261225000000_add_mobile_sessions_and_device_tokens
-- Safe to run if rolling back Phase 3 backend schema additions.
-- Does NOT affect any existing AgriSense web tables or user records.

DROP TABLE IF EXISTS "public"."device_tokens";
DROP TABLE IF EXISTS "public"."refresh_sessions";
