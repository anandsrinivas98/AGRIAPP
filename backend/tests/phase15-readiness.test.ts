import {
  formatPgVectorLiteral,
  getEmbeddingConfig,
  isValidEmbeddingVector,
} from '../src/services/vectorService';

describe('Phase 15 Readiness: pgvector RAG config & dimension guards', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('defaults vector table to knowledge_vectors and embedding dim to 768', () => {
    delete process.env.VECTOR_TABLE_NAME;
    delete process.env.CHROMA_COLLECTION_NAME;
    delete process.env.GEMINI_EMBEDDING_MODEL;
    delete process.env.GEMINI_EMBEDDING_DIM;

    const cfg = getEmbeddingConfig();
    expect(cfg.collectionName).toBe('knowledge_vectors');
    expect(cfg.model).toBe('gemini-embedding-001');
    expect(cfg.dimension).toBe(768);
  });

  it('respects VECTOR_TABLE_NAME, GEMINI_EMBEDDING_MODEL, and GEMINI_EMBEDDING_DIM overrides', () => {
    process.env.VECTOR_TABLE_NAME = 'knowledge_vectors_v2';
    process.env.GEMINI_EMBEDDING_MODEL = 'gemini-embedding-001';
    process.env.GEMINI_EMBEDDING_DIM = '512';

    const cfg = getEmbeddingConfig();
    expect(cfg.collectionName).toBe('knowledge_vectors_v2');
    expect(cfg.dimension).toBe(512);
  });

  it('validates embedding vector dimensions and rejects non-finite values', () => {
    expect(isValidEmbeddingVector([0.1, -0.2, 0.3], 3)).toBe(true);
    expect(isValidEmbeddingVector([0.1, 0.2], 3)).toBe(false);
    expect(isValidEmbeddingVector([0.1, NaN, 0.3], 3)).toBe(false);
    expect(isValidEmbeddingVector([0.1, Infinity, 0.3], 3)).toBe(false);
    expect(isValidEmbeddingVector('bad', 3)).toBe(false);
  });

  it('formats validated vectors into pgvector SQL literals safely', () => {
    expect(formatPgVectorLiteral([0.1, -0.5, 0.25])).toBe('[0.1,-0.5,0.25]');
    expect(() => formatPgVectorLiteral([0.1, NaN])).toThrow('non-finite');
  });
});
