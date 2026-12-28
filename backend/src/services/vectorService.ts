import { PrismaClient } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import path from 'path';

const prisma = new PrismaClient();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export const CURATED_KNOWLEDGE_BASE = [
  {
    id: 'crop_wheat',
    category: 'crops',
    content:
      'Wheat cultivation requires well-drained loamy soil with pH 6.0-7.5. Optimal temperature is 15-25°C. Needs 450-650mm rainfall. Common diseases include rust, smut, and leaf blight. Pests: aphids, armyworms, stem borers.',
  },
  {
    id: 'crop_rice',
    category: 'crops',
    content:
      'Rice grows best in clay or clay loam soil with pH 5.5-6.5. Requires warm humid climate 20-35°C. High water needs with flooding. Diseases: blast, bacterial blight, sheath blight. Pests: stem borers, leaf folders, brown plant hopper.',
  },
  {
    id: 'crop_corn',
    category: 'crops',
    content:
      'Corn needs well-drained fertile soil pH 5.8-7.0. Warm season crop 18-32°C. Moderate to high water 500-800mm. Diseases: corn smut, leaf blight, rust. Pests: corn borers, armyworms, rootworms.',
  },
  {
    id: 'crop_tomato',
    category: 'crops',
    content:
      'Tomato requires fertile well-drained soil pH 6.0-6.8, steady moisture, and airflow. Key diseases: early blight, late blight, leaf curl virus, and Septoria leaf spot. Control whiteflies and stake plants to reduce splash.',
  },
  {
    id: 'disease_leaf_blight',
    category: 'diseases',
    content:
      'Leaf blight symptoms: brown spots on leaves, yellowing, wilting. Caused by fungal infection, high humidity, poor air circulation. Treatment: remove infected leaves, apply recommended fungicide per label, improve drainage. Prevention: crop rotation, resistant varieties.',
  },
  {
    id: 'disease_powdery_mildew',
    category: 'diseases',
    content:
      'Powdery mildew appears as white powdery coating on leaves and stems. Fungal infection from warm days and cool nights. Treatment: sulfur-based fungicides, neem oil spray. Prevention: good air circulation, avoid overhead watering.',
  },
  {
    id: 'disease_root_rot',
    category: 'diseases',
    content:
      'Root rot symptoms: wilting, yellowing, stunted growth, dark roots. Causes: overwatering, poor drainage, soil-borne pathogens. Treatment: improve drainage, reduce watering, apply fungicide. Prevention: well-draining soil.',
  },
  {
    id: 'nutrient_nitrogen',
    category: 'soil',
    content:
      'Nitrogen promotes leaf growth and green color. Deficiency: yellowing of older leaves, stunted growth. Excess: excessive vegetative growth, delayed maturity. Sources: urea, ammonium nitrate, compost, legumes.',
  },
  {
    id: 'nutrient_phosphorus',
    category: 'soil',
    content:
      'Phosphorus essential for root development, flowering, fruiting. Deficiency: purple leaves, poor root growth, delayed maturity. Excess: reduced micronutrient availability. Sources: rock phosphate, bone meal, superphosphate.',
  },
  {
    id: 'nutrient_potassium',
    category: 'soil',
    content:
      'Potassium improves disease resistance, water regulation, fruit quality. Deficiency: brown leaf edges, weak stems, poor fruit. Excess: reduced calcium and magnesium uptake. Sources: potash, wood ash, kelp meal.',
  },
  {
    id: 'pest_aphids',
    category: 'pests',
    content:
      'Aphids are small soft-bodied insects, green or black. Damage: suck plant sap, transmit viruses, honeydew secretion. Control: neem oil, insecticidal soap, ladybugs, lacewings. Prevention: companion planting, reflective mulches.',
  },
  {
    id: 'pest_stem_borers',
    category: 'pests',
    content:
      'Stem borers larvae bore into stems causing dead hearts. Damage: wilting, stem breakage, reduced yield. Control: remove and destroy infested plants, pheromone traps. Prevention: early planting, resistant varieties, crop rotation.',
  },
  {
    id: 'irrigation_practices',
    category: 'irrigation',
    content:
      'Irrigation best practices: water early morning or evening to reduce evaporation. Use drip irrigation for water efficiency. Monitor soil moisture before watering. Adjust frequency based on weather and crop stage. Ensure proper drainage to prevent waterlogging.',
  },
  {
    id: 'organic_farming',
    category: 'organic',
    content:
      'Organic farming uses natural methods: compost for soil fertility, crop rotation to prevent pests, companion planting for pest control, mulching for moisture retention, biological pest control with beneficial insects, green manure for nitrogen.',
  },
] as const;

export function getEmbeddingConfig() {
  const model = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
  const rawDim = Number(process.env.GEMINI_EMBEDDING_DIM || '768');
  const dimension = Number.isFinite(rawDim) && rawDim > 0 ? Math.floor(rawDim) : 768;
  const collectionName =
    (process.env.VECTOR_TABLE_NAME || process.env.CHROMA_COLLECTION_NAME || 'knowledge_vectors').trim() ||
    'knowledge_vectors';
  return { model, dimension, collectionName };
}

export function isValidEmbeddingVector(vec: unknown, expectedDim: number): vec is number[] {
  return (
    Array.isArray(vec) &&
    vec.length === expectedDim &&
    vec.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

/**
 * Format a validated numeric vector into a PostgreSQL pgvector literal: `[0.1,0.2,...]`.
 * Throws if any element is non-finite to guarantee safe parameter binding.
 */
export function formatPgVectorLiteral(vec: number[]): string {
  for (const n of vec) {
    if (typeof n !== 'number' || !Number.isFinite(n)) {
      throw new Error('Vector contains non-finite value');
    }
  }
  return `[${vec.join(',')}]`;
}

class VectorService {
  private ready = false;
  private tableName = 'knowledge_vectors';

  getActiveCollectionName(): string {
    return this.tableName;
  }

  /**
   * Check whether Supabase pgvector table exists and seed curated knowledge if empty.
   * Falls back gracefully without crashing the server when disabled or not yet migrated.
   */
  async initialize(): Promise<void> {
    if (process.env.DISABLE_PGVECTOR === 'true') {
      console.log('ℹ️  pgvector disabled via DISABLE_PGVECTOR — using fallback RAG system');
      return;
    }

    try {
      const check = await prisma.$queryRawUnsafe<{ exists: boolean }[]>(
        `SELECT EXISTS (
           SELECT 1 FROM information_schema.tables
           WHERE table_schema = 'public' AND table_name = 'knowledge_vectors'
         ) AS exists`
      );

      if (!check?.[0]?.exists) {
        console.log('ℹ️  knowledge_vectors table not found — run pgvector migration to enable vector RAG (using fallback RAG)');
        return;
      }

      this.ready = true;
      const countRows = await prisma.$queryRawUnsafe<{ count: string }[]>(
        `SELECT COUNT(*)::text AS count FROM "public"."knowledge_vectors" WHERE "user_id" IS NULL`
      );
      const count = Number(countRows?.[0]?.count ?? 0);
      console.log(`✅ Vector database (Supabase pgvector) initialized (${count} curated documents)`);

      if (count === 0 && process.env.GEMINI_API_KEY) {
        console.log('📝 Seeding curated agricultural knowledge into pgvector...');
        await this.seedKnowledge();
      }
    } catch (error: any) {
      this.ready = false;
      console.warn('⚠️  pgvector unavailable — continuing with fallback RAG:', error?.message || error);
    }
  }

  /**
   * Generate validated embeddings via Gemini (`gemini-embedding-001`, 768-dim).
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    if (!process.env.GEMINI_API_KEY) {
      return [];
    }
    const { model: embeddingModel, dimension: outputDim } = getEmbeddingConfig();
    try {
      const model = genAI.getGenerativeModel({ model: embeddingModel });
      const embeddings: number[][] = [];
      for (const text of texts) {
        const result = await model.embedContent({
          content: { role: 'user', parts: [{ text }] },
          outputDimensionality: outputDim,
        } as any);
        const values: unknown = result.embedding.values;
        if (!isValidEmbeddingVector(values, outputDim)) {
          const got = Array.isArray(values) ? values.length : 'invalid';
          throw new Error(`Embedding dimension mismatch: expected ${outputDim}, got ${got}`);
        }
        embeddings.push(values);
      }
      return embeddings;
    } catch (error: any) {
      if (error?.status === 429 || error?.message?.includes('429') || error?.message?.includes('quota')) {
        console.warn('⚠️  Embedding quota exceeded, skipping vector operation');
        return [];
      }
      console.error('Error generating embeddings:', error?.message || error);
      return [];
    }
  }

  /**
   * Upsert a single vector record using parameterized SQL.
   */
  async upsertVector(params: {
    id: string;
    content: string;
    embedding: number[];
    type?: 'text' | 'image' | 'file';
    category?: string;
    userId?: string | null;
    filename?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const { model: embeddingModel, dimension } = getEmbeddingConfig();
    if (!isValidEmbeddingVector(params.embedding, dimension)) {
      throw new Error(`Invalid embedding vector dimension (expected ${dimension})`);
    }
    const vecLiteral = formatPgVectorLiteral(params.embedding);
    const metaJson = JSON.stringify(params.metadata ?? {});

    await prisma.$executeRawUnsafe(
      `INSERT INTO "public"."knowledge_vectors"
         ("id", "content", "type", "category", "user_id", "filename", "embedding_model", "embedding", "metadata", "updated_at")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector, $9::jsonb, NOW())
       ON CONFLICT ("id") DO UPDATE SET
         "content" = EXCLUDED."content",
         "category" = EXCLUDED."category",
         "embedding_model" = EXCLUDED."embedding_model",
         "embedding" = EXCLUDED."embedding",
         "metadata" = EXCLUDED."metadata",
         "updated_at" = NOW()`,
      params.id,
      params.content,
      params.type ?? 'text',
      params.category ?? null,
      params.userId ?? null,
      params.filename ?? null,
      embeddingModel,
      vecLiteral,
      metaJson
    );
  }

  /**
   * Seed curated agricultural knowledge documents (idempotent upsert).
   */
  async seedKnowledge(): Promise<number> {
    if (!this.ready) return 0;
    const docs = CURATED_KNOWLEDGE_BASE;
    const embeddings = await this.generateEmbeddings(docs.map((d) => d.content));
    if (embeddings.length !== docs.length) {
      console.warn('⚠️  Skipping pgvector seeding — embeddings incomplete');
      return 0;
    }

    for (let i = 0; i < docs.length; i++) {
      await this.upsertVector({
        id: docs[i].id,
        content: docs[i].content,
        embedding: embeddings[i],
        type: 'text',
        category: docs[i].category,
        userId: null,
        metadata: { source: 'curated', schemaVersion: 'v2' },
      });
    }
    console.log(`✅ Seeded ${docs.length} curated knowledge documents into pgvector`);
    return docs.length;
  }

  async storeImageVector(
    imageId: string,
    imageDescription: string,
    imagePath: string,
    userId?: string
  ): Promise<void> {
    if (!this.ready) return;
    try {
      const embeddings = await this.generateEmbeddings([imageDescription]);
      if (embeddings.length === 0) return;
      await this.upsertVector({
        id: imageId,
        content: imageDescription,
        embedding: embeddings[0],
        type: 'image',
        category: 'user_upload',
        userId: userId ?? null,
        filename: path.basename(imagePath),
      });
    } catch (error: any) {
      console.error('Error storing image vector:', error?.message || error);
    }
  }

  async storeFileVector(
    fileId: string,
    fileContent: string,
    filename: string,
    userId?: string
  ): Promise<void> {
    if (!this.ready) return;
    try {
      const embeddings = await this.generateEmbeddings([fileContent]);
      if (embeddings.length === 0) return;
      await this.upsertVector({
        id: fileId,
        content: fileContent,
        embedding: embeddings[0],
        type: 'file',
        category: 'user_upload',
        userId: userId ?? null,
        filename,
      });
    } catch (error: any) {
      console.error('Error storing file vector:', error?.message || error);
    }
  }

  /**
   * Cosine-similarity search scoped strictly to shared curated docs (user_id IS NULL)
   * plus the calling user's own uploads (when userId is supplied).
   */
  async querySimilar(query: string, limit: number = 5, userId?: string): Promise<string[]> {
    if (!this.ready) return [];
    const safeLimit = Math.max(1, Math.min(20, Math.floor(limit)));
    try {
      const queryEmbeddings = await this.generateEmbeddings([query]);
      if (queryEmbeddings.length === 0) return [];
      const vecLiteral = formatPgVectorLiteral(queryEmbeddings[0]);

      const rows = userId
        ? await prisma.$queryRawUnsafe<{ content: string }[]>(
            `SELECT "content"
             FROM "public"."knowledge_vectors"
             WHERE "user_id" IS NULL OR "user_id" = $2
             ORDER BY "embedding" <=> $1::vector
             LIMIT $3`,
            vecLiteral,
            userId,
            safeLimit
          )
        : await prisma.$queryRawUnsafe<{ content: string }[]>(
            `SELECT "content"
             FROM "public"."knowledge_vectors"
             WHERE "user_id" IS NULL
             ORDER BY "embedding" <=> $1::vector
             LIMIT $2`,
            vecLiteral,
            safeLimit
          );

      return rows.map((r) => r.content).filter(Boolean);
    } catch (error: any) {
      console.error('Error querying pgvector:', error?.message || error);
      return [];
    }
  }

  async getRelevantContext(query: string, userId?: string): Promise<string> {
    const similarDocs = await this.querySimilar(query, 3, userId);
    if (similarDocs.length === 0) return '';
    return `\n\n**Relevant Knowledge from Database:**\n${similarDocs
      .map((doc, i) => `${i + 1}. ${doc}`)
      .join('\n\n')}`;
  }
}

export const vectorService = new VectorService();
