import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { geminiService } from '../services/geminiService';
import { vectorService } from '../services/vectorService';
import { chatHistoryService } from '../services/chatHistoryService';
import { cacheService } from '../services/cacheService';
import { documentService } from '../services/documentService';
import { auth } from '../middleware/auth';
import { config } from '../config';

// Extend Express Request type to include user (matches AuthRequest)
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      userId: string;
      email: string;
      role?: string;
    };
  }
}

/**
 * Optional auth middleware — populates req.user if a valid token is present,
 * but does NOT reject the request if there is no token.
 * Used on the chatbot POST so guest users can still chat, but logged-in users
 * get their messages saved under their real userId.
 */
function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    let token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) token = req.cookies?.token;
    if (token) {
      const decoded = jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] }) as any;
      if (!decoded.type || decoded.type === 'access') {
        req.user = decoded;
      }
    }
  } catch {
    // Invalid or missing token — continue as guest
  }
  next();
}

/**
 * Validate image magic bytes (JPEG/PNG/GIF/WEBP) to reject disguised non-image uploads.
 */
function hasValidImageMagicBytes(filePath: string): boolean {
  try {
    const buffer = Buffer.alloc(12);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) return true; // JPEG
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) return true; // PNG
    if (buffer.toString('ascii', 0, 4) === 'GIF8') return true; // GIF
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return true; // WEBP
    return false;
  } catch {
    return false;
  }
}

const router = Router();

// Rate limit: max 20 messages per IP per 10 minutes
const chatRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many messages. Please wait a few minutes before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Initialize vector service (skip during automated Jest tests to avoid open network handles)
if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
  vectorService.initialize().catch(console.error);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/gi, '');
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|csv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

/**
 * Agricultural Knowledge Base for RAG
 * In production, this would be a vector database with embeddings
 */
const agriculturalKnowledge = {
  crops: {
    wheat: {
      soilRequirements: 'Well-drained loamy soil with pH 6.0-7.5',
      climate: 'Cool season crop, optimal temperature 15-25°C',
      waterNeeds: 'Moderate, 450-650mm rainfall',
      diseases: ['Rust', 'Smut', 'Leaf blight'],
      pests: ['Aphids', 'Armyworms', 'Stem borers']
    },
    rice: {
      soilRequirements: 'Clay or clay loam soil with pH 5.5-6.5',
      climate: 'Warm humid climate, 20-35°C',
      waterNeeds: 'High, requires flooding or consistent moisture',
      diseases: ['Blast', 'Bacterial blight', 'Sheath blight'],
      pests: ['Stem borers', 'Leaf folders', 'Brown plant hopper']
    },
    corn: {
      soilRequirements: 'Well-drained fertile soil with pH 5.8-7.0',
      climate: 'Warm season crop, 18-32°C',
      waterNeeds: 'Moderate to high, 500-800mm',
      diseases: ['Corn smut', 'Leaf blight', 'Rust'],
      pests: ['Corn borers', 'Armyworms', 'Rootworms']
    }
  },
  diseases: {
    'leaf blight': {
      symptoms: 'Brown spots on leaves, yellowing, wilting',
      causes: 'Fungal infection, high humidity, poor air circulation',
      treatment: 'Remove infected leaves, apply fungicide, improve drainage',
      prevention: 'Crop rotation, resistant varieties, proper spacing'
    },
    'powdery mildew': {
      symptoms: 'White powdery coating on leaves and stems',
      causes: 'Fungal infection, warm days and cool nights',
      treatment: 'Sulfur-based fungicides, neem oil spray',
      prevention: 'Good air circulation, avoid overhead watering'
    },
    'root rot': {
      symptoms: 'Wilting, yellowing, stunted growth, dark roots',
      causes: 'Overwatering, poor drainage, soil-borne pathogens',
      treatment: 'Improve drainage, reduce watering, apply fungicide',
      prevention: 'Well-draining soil, proper irrigation management'
    }
  },
  soil: {
    nitrogen: {
      role: 'Promotes leaf growth and green color',
      deficiency: 'Yellowing of older leaves, stunted growth',
      excess: 'Excessive vegetative growth, delayed maturity',
      sources: 'Urea, ammonium nitrate, compost, legumes'
    },
    phosphorus: {
      role: 'Root development, flowering, fruiting',
      deficiency: 'Purple leaves, poor root growth, delayed maturity',
      excess: 'Reduced micronutrient availability',
      sources: 'Rock phosphate, bone meal, superphosphate'
    },
    potassium: {
      role: 'Disease resistance, water regulation, fruit quality',
      deficiency: 'Brown leaf edges, weak stems, poor fruit',
      excess: 'Reduced calcium and magnesium uptake',
      sources: 'Potash, wood ash, kelp meal'
    }
  },
  pests: {
    aphids: {
      identification: 'Small soft-bodied insects, green or black',
      damage: 'Suck plant sap, transmit viruses, honeydew secretion',
      control: 'Neem oil, insecticidal soap, ladybugs, lacewings',
      prevention: 'Companion planting, reflective mulches'
    },
    'stem borers': {
      identification: 'Larvae bore into stems, causing dead hearts',
      damage: 'Wilting, stem breakage, reduced yield',
      control: 'Remove and destroy infested plants, pheromone traps',
      prevention: 'Early planting, resistant varieties, crop rotation'
    }
  },
  weather: {
    irrigation: {
      hot_dry: 'Increase irrigation frequency, mulch to retain moisture',
      rainy: 'Reduce irrigation, ensure proper drainage',
      cold: 'Reduce watering, protect sensitive crops',
      windy: 'Avoid spraying, stake tall plants'
    },
    planting: {
      spring: 'Cool season crops: lettuce, peas, spinach',
      summer: 'Warm season crops: tomatoes, peppers, corn',
      fall: 'Cool season crops: broccoli, cabbage, carrots',
      winter: 'Protected cultivation, winter wheat, cover crops'
    }
  }
};

/**
 * Enhanced RAG Function: Retrieve relevant knowledge with fuzzy matching
 */
function retrieveRelevantKnowledge(query: string): string {
  const lowerQuery = query.toLowerCase();
  let relevantInfo: string[] = [];
  let matchScore = 0;

  // Fuzzy matching for common misspellings and variations
  const normalizeQuery = (q: string) => {
    return q
      .replace(/tomatos?/gi, 'tomato')
      .replace(/wheats?/gi, 'wheat')
      .replace(/rices?/gi, 'rice')
      .replace(/corns?/gi, 'corn')
      .replace(/yellowing|yellow|yello/gi, 'yellow')
      .replace(/dieing|dying/gi, 'dying')
      .replace(/fertiliser/gi, 'fertilizer')
      .replace(/watering|waters/gi, 'water');
  };

  const normalizedQuery = normalizeQuery(lowerQuery);

  // Search crops with fuzzy matching
  Object.entries(agriculturalKnowledge.crops).forEach(([crop, info]) => {
    if (normalizedQuery.includes(crop) || lowerQuery.includes(crop.substring(0, 3))) {
      matchScore++;
      relevantInfo.push(`\n🌾 **${crop.charAt(0).toUpperCase() + crop.slice(1)} Growing Guide:**`);
      relevantInfo.push(`• Best soil: ${info.soilRequirements}`);
      relevantInfo.push(`• Climate needs: ${info.climate}`);
      relevantInfo.push(`• Water requirements: ${info.waterNeeds}`);
      relevantInfo.push(`• Watch out for: ${info.diseases.slice(0, 2).join(', ')}`);
      relevantInfo.push(`• Common pests: ${info.pests.slice(0, 2).join(', ')}`);
    }
  });

  // Search diseases with symptom matching
  Object.entries(agriculturalKnowledge.diseases).forEach(([disease, info]) => {
    const diseaseWords = disease.split(' ');
    const hasMatch = diseaseWords.some(word => normalizedQuery.includes(word)) ||
                     normalizedQuery.includes(disease);
    
    if (hasMatch) {
      matchScore++;
      relevantInfo.push(`\n🔬 **${disease.charAt(0).toUpperCase() + disease.slice(1)}:**`);
      relevantInfo.push(`• What to look for: ${info.symptoms}`);
      relevantInfo.push(`• Why it happens: ${info.causes}`);
      relevantInfo.push(`• How to treat: ${info.treatment}`);
      relevantInfo.push(`• Prevention tips: ${info.prevention}`);
    }
  });

  // Search soil nutrients with variations
  const nutrientKeywords = ['nitrogen', 'n', 'npk', 'urea', 'fertilizer', 'nutrient'];
  if (nutrientKeywords.some(k => normalizedQuery.includes(k))) {
    matchScore++;
    const n = agriculturalKnowledge.soil.nitrogen;
    relevantInfo.push(`\n🌱 **Nitrogen (N) - For Leaf Growth:**`);
    relevantInfo.push(`• What it does: ${n.role}`);
    relevantInfo.push(`• Signs of shortage: ${n.deficiency}`);
    relevantInfo.push(`• Where to get it: ${n.sources}`);
  }

  const phosphorusKeywords = ['phosphorus', 'p', 'npk', 'root', 'flower'];
  if (phosphorusKeywords.some(k => normalizedQuery.includes(k))) {
    matchScore++;
    const p = agriculturalKnowledge.soil.phosphorus;
    relevantInfo.push(`\n🌱 **Phosphorus (P) - For Roots & Flowers:**`);
    relevantInfo.push(`• What it does: ${p.role}`);
    relevantInfo.push(`• Signs of shortage: ${p.deficiency}`);
    relevantInfo.push(`• Where to get it: ${p.sources}`);
  }

  const potassiumKeywords = ['potassium', 'k', 'npk', 'fruit', 'quality'];
  if (potassiumKeywords.some(k => normalizedQuery.includes(k))) {
    matchScore++;
    const k = agriculturalKnowledge.soil.potassium;
    relevantInfo.push(`\n🌱 **Potassium (K) - For Strong Plants:**`);
    relevantInfo.push(`• What it does: ${k.role}`);
    relevantInfo.push(`• Signs of shortage: ${k.deficiency}`);
    relevantInfo.push(`• Where to get it: ${k.sources}`);
  }

  // Search pests with fuzzy matching
  Object.entries(agriculturalKnowledge.pests).forEach(([pest, info]) => {
    const pestWords = pest.split(' ');
    const hasMatch = pestWords.some(word => normalizedQuery.includes(word)) ||
                     normalizedQuery.includes('bug') || 
                     normalizedQuery.includes('insect') ||
                     normalizedQuery.includes('eating');
    
    if (hasMatch) {
      matchScore++;
      relevantInfo.push(`\n🐛 **${pest.charAt(0).toUpperCase() + pest.slice(1)}:**`);
      relevantInfo.push(`• How to spot them: ${info.identification}`);
      relevantInfo.push(`• What they do: ${info.damage}`);
      relevantInfo.push(`• How to control: ${info.control}`);
      relevantInfo.push(`• Prevention: ${info.prevention}`);
    }
  });

  // If no specific match, provide general guidance based on keywords
  if (matchScore === 0) {
    if (normalizedQuery.includes('water') || normalizedQuery.includes('irrigation')) {
      relevantInfo.push(`\n💧 **Watering Tips:**`);
      relevantInfo.push(`• Water early morning or evening to reduce evaporation`);
      relevantInfo.push(`• Water deeply but less frequently for strong roots`);
      relevantInfo.push(`• Check soil moisture before watering - stick finger 2 inches deep`);
      relevantInfo.push(`• Use drip irrigation to save water and prevent disease`);
    }
    
    if (normalizedQuery.includes('organic') || normalizedQuery.includes('natural')) {
      relevantInfo.push(`\n🌿 **Organic Farming Tips:**`);
      relevantInfo.push(`• Use compost and cow dung for natural fertilizer`);
      relevantInfo.push(`• Neem oil spray for pest control`);
      relevantInfo.push(`• Crop rotation prevents soil depletion`);
      relevantInfo.push(`• Companion planting (marigolds repel pests)`);
    }
  }

  return relevantInfo.length > 0 
    ? `\n\n📚 **Knowledge Base:**\n${relevantInfo.join('\n')}`
    : '';
}

/**
 * Analyze user intent for smart response routing
 */
function analyzeUserIntent(message: string): {
  type: 'greeting' | 'vague' | 'farming_query' | 'general';
  hasUploadedContent: boolean;
  needsDetailedResponse: boolean;
} {
  const lowerMessage = message.toLowerCase().trim();
  
  // Check for greetings
  const greetings = ['hi', 'hello', 'hey', 'hii', 'helo', 'namaste', 'good morning', 'good evening'];
  if (greetings.some(g => lowerMessage === g || lowerMessage.startsWith(g + ' '))) {
    return { type: 'greeting', hasUploadedContent: false, needsDetailedResponse: false };
  }
  
  // Check for vague queries
  if (lowerMessage.length < 5 || ['tell me', 'help', 'help me', 'what', 'how'].includes(lowerMessage)) {
    return { type: 'vague', hasUploadedContent: false, needsDetailedResponse: false };
  }
  
  // Check for farming-related content
  const farmingKeywords = [
    'crop', 'plant', 'grow', 'farm', 'cultivation', 'seed', 'soil', 'fertilizer', 'pest', 'disease',
    'irrigation', 'harvest', 'yield', 'wheat', 'rice', 'corn', 'tomato', 'potato', 'onion', 'banana',
    'mango', 'cotton', 'sugarcane', 'vegetable', 'fruit', 'organic', 'npk', 'urea', 'compost'
  ];
  
  const isFarmingQuery = farmingKeywords.some(keyword => lowerMessage.includes(keyword));
  
  // Check if detailed response is needed (cultivation guides, step-by-step processes)
  const detailKeywords = ['how to', 'steps', 'guide', 'cultivation', 'farming', 'complete', 'detailed'];
  const needsDetailedResponse = detailKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (isFarmingQuery) {
    return { type: 'farming_query', hasUploadedContent: false, needsDetailedResponse };
  }
  
  return { type: 'general', hasUploadedContent: false, needsDetailedResponse: false };
}

/**
 * Generate AI response using Gemini API
 * RAG is ONLY used when image or file is uploaded
 */
async function generateAIResponse(
  message: string,
  conversationHistory: any[],
  ragContext: string,
  imageAnalysis?: string,
  fileContent?: string
): Promise<string> {
  try {
    const intent = analyzeUserIntent(message);

    if (!geminiService.isConfigured()) {
      console.warn('⚠️ No AI key configured, using fallback responses');
      return generateFallbackResponse(message, intent);
    }

    const hasUploadedContent = !!(imageAnalysis || fileContent);

    // Cache only plain text queries (no uploads, no conversation context)
    const cacheKey = !hasUploadedContent && conversationHistory.length === 0
      ? `chat:${crypto.createHash('md5').update(message.toLowerCase().trim()).digest('hex')}`
      : null;

    if (cacheKey) {
      const cached = await cacheService.get<string>(cacheKey);
      if (cached) {
        console.log('✅ Cache hit for query:', message.substring(0, 50));
        return cached;
      }
    }

    let contextForAI = '';
    if (imageAnalysis) contextForAI += `\n\n🖼️ IMAGE ANALYSIS (from Gemini Vision):\n${imageAnalysis}`;
    if (fileContent) contextForAI += `\n\n📄 DOCUMENT CONTENT:\n${fileContent}`;
    if (ragContext) contextForAI += `\n\n📚 KNOWLEDGE BASE:\n${ragContext}`;

    // For fallback models: make the user message explicitly include image context
    // so text-only models can still give relevant answers
    const enrichedMessage = imageAnalysis
      ? `The user uploaded a plant/crop image. Here is what was found in the image:\n\n${imageAnalysis}\n\nUser's question: ${message || 'Please analyze this image and provide farming advice.'}`
      : fileContent
      ? `The user uploaded a document. Here is the document content:\n\n${fileContent}\n\nUser's question: ${message || 'Please analyze this document and answer any questions about it.'}`
      : message;

    const chatHistory = conversationHistory.slice(-4).map((msg: any) => ({
      role: (msg.role === 'user' ? 'user' : 'model') as 'user' | 'model',
      parts: String(msg.content)
    }));

    const response = await geminiService.generateResponse(enrichedMessage, contextForAI, chatHistory, intent);
    // Cache the response for 1 hour (plain text queries only)
    if (cacheKey && response) {
      await cacheService.set(cacheKey, response, 3600);
    }

    return response;
  } catch (error: any) {
    console.error('AI generation error:', error);
    const intent = analyzeUserIntent(message);
    return generateFallbackResponse(message, intent);
  }
}

/**
 * Fallback response when Gemini is unavailable
 */
function generateFallbackResponse(
  message: string,
  intent: { type: string; hasUploadedContent: boolean; needsDetailedResponse: boolean }
): string {
  const lowerMessage = message.toLowerCase();
  
  // Handle greetings
  if (intent.type === 'greeting') {
    return `Hello! 👋 I'm your AI farming assistant powered by advanced AI.\n\nI can help you with:\n🌾 Complete crop cultivation guides\n🔬 Disease and pest identification\n🌱 Soil health and fertilizer advice\n💧 Irrigation and water management\n📊 Yield estimation and cost planning\n\nWhat farming question do you have today?`;
  }
  
  // Handle vague queries
  if (intent.type === 'vague') {
    return `I'm ready to help with your farming needs! 🚜\n\nI can provide:\n• Step-by-step crop cultivation guides\n• Solutions for plant diseases and pests\n• Fertilizer schedules and soil management\n• Irrigation timing and techniques\n• Cost estimation and yield planning\n• Organic farming methods\n\nWhat specific farming topic would you like to discuss?`;
  }
  
  // Handle farming queries with specific crop detection
  if (intent.type === 'farming_query') {
    // Try to detect crop from message
    const crops = ['wheat', 'rice', 'corn', 'tomato', 'potato', 'onion', 'banana', 'mango', 'cotton', 'sugarcane'];
    const detectedCrop = crops.find(crop => lowerMessage.includes(crop));
    
    if (detectedCrop && intent.needsDetailedResponse) {
      return `I can provide a complete ${detectedCrop} cultivation guide! 🌾\n\n**What I'll cover:**\n• Land preparation and soil requirements\n• Seed selection and sowing methods\n• Complete fertilizer schedule with quantities\n• Irrigation timing and water management\n• Pest and disease prevention\n• Harvesting guidelines and yield estimation\n• Cost breakdown and profit analysis\n\nFor the most accurate advice, please tell me:\n• Your farm size (in acres)\n• Your location or state\n• Your experience level\n\nShall I provide the complete ${detectedCrop} farming guide?`;
    }
    
    if (detectedCrop) {
      return `I can help you with ${detectedCrop} farming! 🌱\n\nI can provide specific guidance on:\n• Growing techniques and best practices\n• Problem diagnosis and solutions\n• Fertilizer recommendations\n• Pest and disease management\n• Harvesting and post-harvest care\n\nWhat specific aspect of ${detectedCrop} farming do you need help with?`;
    }
    
    // General farming query
    return `I'm here to help with your farming question! 🚜\n\nI can provide detailed guidance on:\n• Any crop cultivation from A to Z\n• Disease and pest problem solving\n• Soil testing and fertilizer planning\n• Irrigation scheduling and water management\n• Organic farming techniques\n• Cost estimation and profit planning\n\nWhat specific farming challenge can I help you solve?`;
  }
  
  // General response
  return `I'm your AI farming assistant! 🌾\n\nI can help you with comprehensive farming guidance including crop cultivation, problem solving, and agricultural planning.\n\nWhat farming question do you have for me?`;
}

/**
 * Analyze uploaded image using Gemini Vision
 */
async function analyzeImage(imagePath: string, imageId: string): Promise<string> {
  try {
    if (!geminiService.isConfigured()) return '';
    const analysis = await geminiService.analyzeImage(imagePath);
    if (analysis) await vectorService.storeImageVector(imageId, analysis, imagePath);
    return analysis;
  } catch (error) {
    console.error('Image analysis error:', error);
    return '';
  }
}

/**
 * Smart cache key — includes session doc hash so doc-based queries
 * are never served stale answers from a different session's cache
 */
function buildCacheKey(message: string, sessionId: string, hasDocuments: boolean): string | null {
  // Never cache if session has documents (answers depend on doc content)
  if (hasDocuments) return null;
  const normalized = message.toLowerCase().trim();
  // Don't cache very short or greeting messages — low value
  if (normalized.length < 10) return null;
  const hash = crypto.createHash('md5').update(normalized).digest('hex');
  return `chat:${hash}`;
}

/**
 * Main POST handler — hybrid routing:
 * 1. Image upload  → Gemini Vision analysis → LLM with image context
 * 2. File upload   → documentService chunks → stored in session
 * 3. Query + docs  → smart routing: doc-related? RAG : LLM
 * 4. Plain query   → Redis cache check → LLM
 */

/**
 * @swagger
 * /api/chatbot:
 *   post:
 *     summary: Send message to AI chatbot
 *     tags: [Chatbot]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *               conversationHistory:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: AI response generated successfully
 */
router.post('/', chatRateLimit, optionalAuth, upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'file', maxCount: 1 }
]), async (req, res): Promise<void> => {
  try {
    const { message, conversationHistory, sessionId, userId } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!message) {
      res.status(400).json({ success: false, message: 'Message is required' });
      return;
    }

    const chatUserId = req.user?.userId || 'guest';
    const chatSessionId = sessionId || `session_${chatUserId}_${Date.now()}`;

    // ── 1. Load conversation history ────────────────────────────────────────
    let history: any[] = [];
    try {
      history = sessionId
        ? await chatHistoryService.getContextHistory(sessionId, chatUserId)
        : conversationHistory ? JSON.parse(conversationHistory) : [];
    } catch { history = []; }

    // ── 2. Process image upload (magic-byte check + Gemini Vision) ───────────
    let imageAnalysis = '';
    if (files?.image?.[0]) {
      const imgPath = files.image[0].path;
      if (!hasValidImageMagicBytes(imgPath)) {
        try { fs.unlinkSync(imgPath); } catch {}
        res.status(400).json({ success: false, message: 'Invalid image file content. Upload a valid JPEG, PNG, GIF, or WebP image.' });
        return;
      }
      imageAnalysis = await analyzeImage(imgPath, `img_${Date.now()}`);
      try { fs.unlinkSync(imgPath); } catch {}
    }

    // ── 3. Process document upload → chunk → store in session ───────────────
    let docProcessed = false;
    let docFilename = '';
    if (files?.file?.[0]) {
      const f = files.file[0];
      try {
        const result = await documentService.processDocument(f.path, f.originalname, chatSessionId);
        docProcessed = true;
        docFilename = f.originalname;
        console.log(`📄 Doc processed: ${result.chunks} chunks, duplicate=${result.duplicate}`);
      } catch (err) {
        console.error('Doc processing error:', err);
      } finally {
        try { fs.unlinkSync(f.path); } catch {}
      }
    }

    // ── 4. Smart routing decision ────────────────────────────────────────────
    const sessionHasDocs = await documentService.hasDocuments(chatSessionId);
    const isDocQuery = sessionHasDocs
      ? await documentService.isQueryDocumentRelated(message, chatSessionId)
      : false;

    // ── 5. Redis cache check (only for plain LLM queries) ───────────────────
    const cacheKey = buildCacheKey(message, chatSessionId, sessionHasDocs);
    if (cacheKey && !imageAnalysis) {
      const cached = await cacheService.get<string>(cacheKey);
      if (cached) {
        console.log('⚡ Cache hit:', message.substring(0, 40));
        let historyPersisted = true;
        try {
          await chatHistoryService.saveMessage(chatSessionId, chatUserId, message, 'user');
          await chatHistoryService.saveMessage(chatSessionId, chatUserId, cached, 'assistant');
        } catch (saveErr: any) {
          historyPersisted = false;
          console.warn('⚠️ Chat cache-hit persistence skipped:', saveErr?.message);
        }
        res.json({
          success: true,
          data: {
            response: cached,
            sessionId: chatSessionId,
            mode: 'llm',
            source: 'cache',
            model: 'cache',
            isFallback: false,
            cached: true,
            historyPersisted,
            timestamp: new Date().toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, month: 'short', day: 'numeric' }),
          },
        });
        return;
      }
    }

    // ── 6. Build context for LLM ─────────────────────────────────────────────
    let contextForAI = '';
    let enrichedMessage = message;

    if (imageAnalysis) {
      // Image path: embed vision analysis directly in message for all models
      contextForAI = `🖼️ IMAGE ANALYSIS:\n${imageAnalysis}`;
      enrichedMessage = `The user uploaded a plant/crop image. Gemini Vision analysis:\n\n${imageAnalysis}\n\nUser question: ${message || 'Please analyze this image.'}`;

    } else if (docProcessed && !isDocQuery) {
      // Doc just uploaded — confirm receipt and summarize
      const meta = await documentService.getSessionDocMeta(chatSessionId);
      enrichedMessage = `The user just uploaded a document: "${docFilename}". Acknowledge the upload and let them know they can ask questions about it. Documents in session: ${meta.filenames.join(', ')}.`;

    } else if (isDocQuery) {
      // Doc-related query — retrieve relevant chunks
      const chunks = await documentService.retrieveRelevantChunks(message, chatSessionId);
      if (chunks) {
        contextForAI = `📄 DOCUMENT CONTEXT (from uploaded files):\n\n${chunks}`;
        enrichedMessage = `Answer the following question based on the uploaded document content.\n\nDocument excerpts:\n${chunks}\n\nQuestion: ${message}`;
        console.log('📚 RAG mode: doc-related query');
      }

    } else {
      // Plain LLM — optionally enrich with agricultural knowledge base
      const kbContext = retrieveRelevantKnowledge(message);
      if (kbContext) contextForAI = kbContext;
      console.log('🤖 LLM mode: general query');
    }

    // ── 7. Generate response ─────────────────────────────────────────────────
    const chatHistory = history.slice(-4).map((msg: any) => ({
      role: (msg.role === 'user' ? 'user' : 'model') as 'user' | 'model',
      parts: String(msg.parts || msg.content || ''),
    }));

    let aiResponse: string;
    let source: 'gemini' | 'openrouter' | 'fallback' = 'fallback';
    let model = 'local-fallback';
    let isFallback = false;
    let fallbackReason: string | undefined;

    try {
      const gen = await geminiService.generateResponseWithMeta(enrichedMessage, contextForAI, chatHistory);
      aiResponse = gen.text;
      source = gen.source;
      model = gen.model;
    } catch (err: any) {
      console.error('AI generation error:', err?.message || err);
      aiResponse = generateFallbackResponse(message, analyzeUserIntent(message));
      source = 'fallback';
      model = 'local-fallback';
      isFallback = true;
      fallbackReason = 'AI providers temporarily unavailable. Showing guided offline response.';
    }

    // ── 8. Cache ONLY live LLM responses (never cache fallback text!) ────────
    if (cacheKey && aiResponse && !isFallback && !imageAnalysis && !isDocQuery) {
      await cacheService.set(cacheKey, aiResponse, 3600);
    }

    // ── 9. Save to history (non-fatal for guest/DB hiccups so live AI reply isn't discarded) ──
    let historyPersisted = true;
    try {
      await chatHistoryService.saveMessage(chatSessionId, chatUserId, message, 'user');
      await chatHistoryService.saveMessage(chatSessionId, chatUserId, aiResponse, 'assistant');
    } catch (saveErr: any) {
      historyPersisted = false;
      console.warn('⚠️ Chat history persistence skipped:', saveErr?.message);
    }

    res.json({
      success: true,
      data: {
        response: aiResponse,
        sessionId: chatSessionId,
        mode: imageAnalysis ? 'vision' : isDocQuery ? 'rag' : 'llm',
        source,
        model,
        isFallback,
        ...(fallbackReason ? { fallbackReason } : {}),
        historyPersisted,
        timestamp: new Date().toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, month: 'short', day: 'numeric' }),
      },
    });

  } catch (error: any) {
    console.error('Chatbot error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate response' });
  }
});

/**
 * Get chat history for a session (strict ownership enforced)
 * GET /api/chatbot/history/:sessionId
 */
router.get('/history/:sessionId', auth, async (req, res): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const ownership = await chatHistoryService.verifySessionOwnership(sessionId, userId);
    if (ownership === 'forbidden') {
      res.status(403).json({ success: false, message: 'Access denied to this chat session' });
      return;
    }

    const history = ownership === 'owned'
      ? await chatHistoryService.getReadableHistory(sessionId, userId)
      : [];

    res.json({
      success: true,
      data: {
        sessionId,
        history,
        count: history.length
      }
    });
  } catch (error: any) {
    console.error('Get history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat history'
    });
  }
});

/**
 * Get all chat sessions for a user
 * GET /api/chatbot/sessions
 */
router.get('/sessions', auth, async (req, res): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const sessions = await chatHistoryService.getUserSessions(userId);

    res.json({
      success: true,
      data: {
        sessions,
        count: sessions.length
      }
    });
  } catch (error: any) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve sessions'
    });
  }
});

/**
 * Clear chat history for a session (authenticated & owner-verified)
 * DELETE /api/chatbot/history/:sessionId
 */
router.delete('/history/:sessionId', auth, async (req, res): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const clearResult = await chatHistoryService.clearHistory(sessionId, userId);
    if (clearResult.status === 'forbidden') {
      res.status(403).json({ success: false, message: 'Access denied: you do not own this chat session' });
      return;
    }

    await documentService.clearSessionDocs(sessionId);

    res.json({ success: true, message: 'Chat history cleared successfully' });
  } catch (error: any) {
    console.error('Clear history error:', error);
    res.status(500).json({ success: false, message: 'Failed to clear chat history' });
  }
});

export default router;
