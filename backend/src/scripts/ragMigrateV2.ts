/**
 * Non-destructive Supabase pgvector seed & smoke-check script (replaces ChromaDB migration).
 *
 * SAFETY DEFAULTS:
 *  - Runs in DRY-RUN mode unless --execute is explicitly passed.
 *  - Validates embedding dimensions strictly against GEMINI_EMBEDDING_DIM (default 768).
 *
 * Usage:
 *   npx ts-node src/scripts/ragMigrateV2.ts             # dry-run plan + config check
 *   npx ts-node src/scripts/ragMigrateV2.ts --execute   # upsert curated docs into knowledge_vectors
 */

import dotenv from 'dotenv';
dotenv.config();

import {
  CURATED_KNOWLEDGE_BASE,
  getEmbeddingConfig,
  vectorService,
} from '../services/vectorService';

async function main() {
  const execute = process.argv.includes('--execute');
  const { model, dimension, collectionName } = getEmbeddingConfig();

  console.log('=== AgriSense pgvector Knowledge Seeder ===');
  console.log(`Mode:             ${execute ? 'EXECUTE (idempotent upsert)' : 'DRY-RUN (no writes)'}`);
  console.log(`Target table:     public.${collectionName}`);
  console.log(`Embedding model:  ${model}`);
  console.log(`Vector dimension: ${dimension}`);
  console.log(`Curated docs:     ${CURATED_KNOWLEDGE_BASE.length}`);
  console.log(`DATABASE_URL set: ${Boolean(process.env.DATABASE_URL)}`);
  console.log(`GEMINI_KEY set:   ${Boolean(process.env.GEMINI_API_KEY)}`);

  if (!execute) {
    console.log('\nDry-run complete. No database or API calls performed.');
    return;
  }

  await vectorService.initialize();
  const seeded = await vectorService.seedKnowledge();
  const hits = await vectorService.querySimilar('yellow older leaves nitrogen rice', 2);
  console.log(`Seeded count: ${seeded}`);
  console.log('Smoke query top hits:', hits.map((h) => h.slice(0, 72)));
}

main().catch((err) => {
  console.error('pgvector seed error:', err.message);
  process.exit(1);
});
