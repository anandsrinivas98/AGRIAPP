/**
 * Rollback guide for Supabase pgvector knowledge store.
 * Non-destructive: prints safe rollback steps without deleting data.
 */

import dotenv from 'dotenv';
dotenv.config();

import { getEmbeddingConfig } from '../services/vectorService';

const config = getEmbeddingConfig();
console.log('=== AgriSense pgvector Rollback Guide ===');
console.log(`Active table:    public.${config.collectionName}`);
console.log(`Embedding model: ${config.model} (${config.dimension})`);
console.log('\nSafe rollback options:');
console.log('  1. Instant soft-disable: set DISABLE_PGVECTOR=true and restart backend.');
console.log('  2. Full table rollback (only after backup): run');
console.log('     backend/prisma/migrations/20261229000000_add_pgvector_knowledge/rollback.sql');
