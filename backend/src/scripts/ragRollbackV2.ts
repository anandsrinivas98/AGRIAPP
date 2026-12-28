/**
 * Safe rollback helper for RAG collection switch (v2 -> agricultural_knowledge).
 *
 * Non-destructive by design: prints the exact rollback pointer change and never
 * deletes collections unless an operator manually removes a test collection.
 */

import dotenv from 'dotenv';
dotenv.config();

import { getEmbeddingConfig } from '../services/vectorService';

const config = getEmbeddingConfig();
console.log('=== AgriSense RAG Rollback Guide ===');
console.log(`Current active CHROMA_COLLECTION_NAME: ${config.collectionName}`);
console.log(`Current embedding model / dim:         ${config.model} (${config.dimension})`);
console.log('\nTo roll back instantly with zero data loss:');
console.log('  1. Set CHROMA_COLLECTION_NAME=agricultural_knowledge in your backend environment.');
console.log('  2. Restart the backend service.');
console.log('  3. Leave agricultural_knowledge_v2 intact for post-incident inspection.');
console.log('  4. Never delete production collections without explicit backup and owner sign-off.');
