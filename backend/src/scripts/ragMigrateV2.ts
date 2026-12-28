/**
 * Non-destructive RAG vector collection migration helper (v1 -> agricultural_knowledge_v2).
 *
 * SAFETY DEFAULTS:
 *  - Runs in DRY-RUN mode unless --execute is explicitly passed.
 *  - REFUSES to overwrite or delete the legacy 'agricultural_knowledge' collection.
 *  - Validates embedding dimensions strictly against GEMINI_EMBEDDING_DIM (default 768).
 *
 * Usage:
 *   npx ts-node src/scripts/ragMigrateV2.ts                   # dry-run plan + config check
 *   npx ts-node src/scripts/ragMigrateV2.ts --execute         # create & seed agricultural_knowledge_v2
 */

import dotenv from 'dotenv';
dotenv.config();

import { CloudClient } from 'chromadb';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { getEmbeddingConfig, isValidEmbeddingVector } from '../services/vectorService';

const LEGACY_COLLECTION = 'agricultural_knowledge';
const TARGET_COLLECTION = process.env.CHROMA_TARGET_COLLECTION || 'agricultural_knowledge_v2';

const CORE_DOCS = [
  { id: 'v2_crop_wheat', category: 'crops', content: 'Wheat thrives in well-drained loamy soil (pH 6.0-7.5), 15-25°C, 450-650mm rainfall. Watch for rust, smut, leaf blight, and aphids.' },
  { id: 'v2_crop_rice', category: 'crops', content: 'Rice suits clay or clay loam soil (pH 5.5-6.5), warm humid climate 20-35°C. Watch for blast, bacterial blight, sheath blight, stem borers, and brown plant hopper.' },
  { id: 'v2_crop_tomato', category: 'crops', content: 'Tomato requires fertile drained soil (pH 6.0-6.8), steady moisture, and airflow. Key diseases: early blight, late blight, leaf curl virus, and Septoria leaf spot.' },
  { id: 'v2_disease_blight', category: 'diseases', content: 'Leaf blight causes brown concentric spots, yellowing, and wilting in humid conditions. Remove affected foliage, improve airflow, rotate crops, and consult label directions for fungicide.' },
  { id: 'v2_soil_npk', category: 'soil', content: 'Nitrogen drives leaf growth (deficiency: yellow older leaves); Phosphorus supports roots/flowering (deficiency: purpling); Potassium builds disease resilience and fruit quality (deficiency: scorched leaf edges).' },
  { id: 'v2_irrigation', category: 'irrigation', content: 'Irrigate early morning or evening to cut evaporation. Prefer drip irrigation, check soil moisture before watering, and ensure drainage to prevent root rot.' },
];

async function main() {
  const execute = process.argv.includes('--execute');
  const { model, dimension } = getEmbeddingConfig();

  console.log('=== AgriSense RAG v2 Migration ===');
  console.log(`Mode:              ${execute ? 'EXECUTE (non-destructive v2)' : 'DRY-RUN (no writes)'}`);
  console.log(`Legacy collection: ${LEGACY_COLLECTION} (UNTOUCHED)`);
  console.log(`Target collection: ${TARGET_COLLECTION}`);
  console.log(`Embedding model:   ${model}`);
  console.log(`Vector dimension:  ${dimension}`);
  console.log(`Documents queued:  ${CORE_DOCS.length}`);

  if (TARGET_COLLECTION === LEGACY_COLLECTION) {
    throw new Error('Refusing to target the legacy collection directly. Set CHROMA_TARGET_COLLECTION=agricultural_knowledge_v2.');
  }

  const hasChroma = Boolean(process.env.CHROMA_API_KEY && process.env.CHROMA_TENANT && process.env.CHROMA_DATABASE);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  console.log(`ChromaDB env set:  ${hasChroma}`);
  console.log(`Gemini key set:    ${hasGemini}`);

  if (!execute) {
    console.log('\nDry-run complete. No network or database changes were performed.');
    console.log('To run against an isolated ChromaDB collection later:');
    console.log('  CHROMA_TARGET_COLLECTION=agricultural_knowledge_v2 npx ts-node src/scripts/ragMigrateV2.ts --execute');
    return;
  }

  if (!hasChroma || !hasGemini) {
    throw new Error('Missing required env vars (CHROMA_API_KEY, CHROMA_TENANT, CHROMA_DATABASE, GEMINI_API_KEY).');
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const embedModel = genAI.getGenerativeModel({ model });

  console.log('\nGenerating validated embeddings...');
  const embeddings: number[][] = [];
  for (const doc of CORE_DOCS) {
    const res = await embedModel.embedContent({
      content: { role: 'user', parts: [{ text: doc.content }] },
      outputDimensionality: dimension,
    } as any);
    const values = res.embedding.values;
    if (!isValidEmbeddingVector(values, dimension)) {
      throw new Error(`Dimension check failed for ${doc.id}: expected ${dimension}`);
    }
    embeddings.push(values);
  }

  const client = new CloudClient({
    apiKey: process.env.CHROMA_API_KEY!,
    tenant: process.env.CHROMA_TENANT!,
    database: process.env.CHROMA_DATABASE!,
  });

  const collection = await client.getOrCreateCollection({
    name: TARGET_COLLECTION,
    metadata: {
      schemaVersion: 'v2',
      embeddingModel: model,
      dimension: String(dimension),
      createdAt: new Date().toISOString(),
    },
  });

  await collection.upsert({
    ids: CORE_DOCS.map((d) => d.id),
    documents: CORE_DOCS.map((d) => d.content),
    embeddings,
    metadatas: CORE_DOCS.map((d) => ({
      type: 'text',
      category: d.category,
      schemaVersion: 'v2',
      embeddingModel: model,
      timestamp: new Date().toISOString(),
    })),
  });

  // Smoke-check retrieval relevance
  const probe = await embedModel.embedContent({
    content: { role: 'user', parts: [{ text: 'yellow older leaves nitrogen rice' }] },
    outputDimensionality: dimension,
  } as any);
  const queryRes = await collection.query({
    queryEmbeddings: [probe.embedding.values],
    nResults: 2,
  });
  console.log('\n✅ Upsert succeeded. Top retrieval IDs:', queryRes.ids?.[0] ?? []);
  console.log(`Next step: validate staging with CHROMA_COLLECTION_NAME=${TARGET_COLLECTION} before switching prod.`);
}

main().catch((err) => {
  console.error('RAG v2 migration error:', err.message);
  process.exit(1);
});
