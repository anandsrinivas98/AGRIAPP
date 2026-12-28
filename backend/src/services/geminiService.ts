import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { PdfDetector } from './pdfDetector';
import { pdfOcrService } from './pdfOcrService';

// Initialize Gemini (primary)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// OpenRouter config (fallback chain)
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || '';

// openrouter/free automatically picks a random available free model,
// filtering for features needed by the request (tool calling, vision, etc.)
// No need to maintain a hardcoded list — OpenRouter keeps it up to date.
const OPENROUTER_MODELS = [
  'openrouter/free',
];

interface ChatMessage {
  role: 'user' | 'model';
  parts: string;
}

export type AiProviderSource = 'gemini' | 'openrouter';

export interface AiGenerationResult {
  text: string;
  source: AiProviderSource;
  model: string;
  latencyMs: number;
}

const AI_PROVIDER_TIMEOUT_MS = Number(process.env.AI_PROVIDER_TIMEOUT_MS || '18000');

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const DEFAULT_GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite';

function cleanAiResponse(text: string): string {
  return text
    .replace(/^\s*\*{0,2}\[(?:Direct Answer|How I Can Help You|Main Section[^\]]*|Secondary Section[^\]]*|Step-by-Step Guide|Recommended Action|Quick Summary)\]\*{0,2}:?\s*/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

class GeminiService {
  private geminiModel: GenerativeModel;
  private modelName: string = DEFAULT_GEMINI_MODEL;

  constructor() {
    this.geminiModel = genAI.getGenerativeModel({
      model: this.modelName,
      generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
    });
    console.log(`✅ AI service initialized — Gemini (${this.modelName}) → OpenRouter fallback chain ready`);
  }

  private buildSystemPrompt(context: string): string {
    const base = `You are AgriSense AI, a warm, helpful, and knowledgeable farming assistant speaking directly to farmers in plain, natural language.

WRITING STYLE:
- Sound like a friendly local agricultural expert, never like a form or template.
- Never use square-bracket labels such as [Direct Answer], [How I Can Help You], [Main Section], or [Summary].
- Start naturally with a clear 1-2 sentence answer or warm greeting.
- For greetings (like "hi" or "hello"), reply briefly and naturally in 1-2 friendly sentences and ask what crop or farming question they need help with.
- Use short headings in **bold** only when helpful for longer advice, plus concise bullet points (3-4 per section) or numbered steps for instructions.
- Keep sentences short and simple with zero unnecessary jargon.
- Add a short closing tip only when it genuinely helps.`;

    const hasContext = context && context.trim().length > 50;
    if (hasContext) {
      return `${base}\n\nUse the following knowledge base context to give specific advice:\n\nCONTEXT:\n${context}`;
    }
    return base;
  }

  /**
   * Try OpenRouter with a specific model
   */
  private async tryOpenRouter(
    model: string,
    systemPrompt: string,
    history: ChatMessage[],
    userMessage: string
  ): Promise<string> {
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-4).map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.parts,
      })),
      { role: 'user', content: userMessage },
    ];

    const res = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://agriapp-one.vercel.app',
        'X-Title': 'AgriSense AI Assistant',
      },
      body: JSON.stringify({ model, messages, max_tokens: 1024, temperature: 0.7 }),
      signal: AbortSignal.timeout(AI_PROVIDER_TIMEOUT_MS),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OpenRouter ${model} failed: ${res.status} ${err}`);
    }

    const data = await res.json() as any;
    const text = data.choices?.[0]?.message?.content || '';
    if (!text.trim()) throw new Error(`Empty response from ${model}`);
    return text;
  }

  /**
   * Main response generator with explicit provider metadata so callers never
   * disguise fallback text as live AI output.
   */
  async generateResponseWithMeta(
    userMessage: string,
    context: string,
    conversationHistory: ChatMessage[] = [],
    intent?: any
  ): Promise<AiGenerationResult> {
    const systemPrompt = this.buildSystemPrompt(context);
    const errors: string[] = [];

    // Step 1: Try Gemini
    if (process.env.GEMINI_API_KEY) {
      const started = Date.now();
      try {
        const history = conversationHistory
          .slice(-4)
          .filter(m => m.role && m.parts?.trim())
          .map(m => ({ role: m.role, parts: [{ text: m.parts }] }));

        if (history.length > 0 && history[0].role !== 'user') history.shift();

        const chat = this.geminiModel.startChat({ history });
        const result = await withTimeout(
          chat.sendMessage(`${systemPrompt}\n\nFarmer's Question: ${userMessage}`),
          AI_PROVIDER_TIMEOUT_MS,
          'Gemini'
        );
        const text = cleanAiResponse(result.response.text());
        if (text) {
          console.log(`✅ Response from Gemini (${this.modelName}, ${Date.now() - started}ms)`);
          return { text, source: 'gemini', model: this.modelName, latencyMs: Date.now() - started };
        }
        throw new Error('Empty Gemini response');
      } catch (error: any) {
        const isQuota = error.status === 429 || error.message?.includes('quota') || error.message?.includes('429');
        const reason = isQuota ? 'quota' : (error?.message || 'error');
        errors.push(`gemini:${reason}`);
        console.warn(`⚠️ Gemini failed (${reason}), trying OpenRouter...`);
      }
    }

    // Step 2: Try OpenRouter models in order
    if (OPENROUTER_KEY) {
      for (const model of OPENROUTER_MODELS) {
        const started = Date.now();
        try {
          const text = await this.tryOpenRouter(model, systemPrompt, conversationHistory, userMessage);
          console.log(`✅ Response from OpenRouter: ${model} (${Date.now() - started}ms)`);
          return { text, source: 'openrouter', model, latencyMs: Date.now() - started };
        } catch (error: any) {
          errors.push(`openrouter:${error?.message || 'error'}`);
          console.warn(`⚠️ OpenRouter ${model} failed: ${error.message}`);
        }
      }
    }

    throw new Error(`All AI providers failed (${errors.join('; ') || 'no API keys configured'}). Please try again in a moment.`);
  }

  /**
   * Backwards-compatible helper returning only generated text.
   */
  async generateResponse(
    userMessage: string,
    context: string,
    conversationHistory: ChatMessage[] = [],
    intent?: any
  ): Promise<string> {
    const result = await this.generateResponseWithMeta(userMessage, context, conversationHistory, intent);
    return result.text;
  }

  /**
   * Analyze image — Gemini Vision only (others don't support it on free tier)
   * Returns detailed structured analysis to be passed as context to text models
   */
  async analyzeImage(imagePath: string, prompt: string = ''): Promise<string> {
    try {
      const imageData = fs.readFileSync(imagePath);
      const base64Image = imageData.toString('base64');
      const ext = imagePath.split('.').pop()?.toLowerCase();
      const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

      const analysisPrompt = prompt || `You are an expert agricultural AI analyzing a farm/plant image.
Provide a detailed structured analysis with these sections:

**Plant/Crop Identified**
- Name and variety if visible
- Growth stage

**Current Condition**
- Overall health status (Healthy / Stressed / Diseased / Pest-affected)
- Visual symptoms observed

**Issues Detected**
- List any diseases, pests, nutrient deficiencies, or stress signs with specific symptoms

**Recommended Actions**
1. Immediate steps to take
2. Treatment options (organic and chemical)
3. Preventive measures

**Additional Notes**
- Any other observations relevant to the farmer

Be specific, practical, and farmer-friendly.`;

      const visionModel = genAI.getGenerativeModel({ model: this.modelName });
      const result = await visionModel.generateContent([
        analysisPrompt,
        { inlineData: { data: base64Image, mimeType } },
      ]);
      const analysis = result.response.text();
      console.log('✅ Image analyzed by Gemini Vision');
      return analysis;
    } catch (error: any) {
      console.error('Image analysis error:', error);
      // Return empty string so caller knows analysis failed
      return '';
    }
  }

  /**
   * Extract raw text from uploaded document (PDF, DOCX, TXT, CSV)
   * Returns the actual document text — no summarization, preserves all content
   */
  async extractTextFromFile(filePath: string, fileType: string): Promise<string> {
    try {
      const ext = path.extname(filePath).toLowerCase();
      let rawText = '';

      if (ext === '.pdf') {
        const dataBuffer = fs.readFileSync(filePath);
        const pdfData = await pdfParse(dataBuffer);

        const detector = new PdfDetector();
        const classification = detector.classify(dataBuffer, pdfData.text, pdfData.numpages);

        if (classification.type === 'image-based' && process.env.ENABLE_OCR !== 'false') {
          try {
            const ocrResult = await pdfOcrService.extractWithOcr(dataBuffer, path.basename(filePath));
            rawText = ocrResult.text;
          } catch (err) {
            return 'Could not extract text from this document. Please ensure the scan quality is sufficient or try a different file.';
          }
        } else {
          rawText = classification.rawText;
        }
      } else if (ext === '.docx' || ext === '.doc') {
        // Proper DOCX parsing
        const result = await mammoth.extractRawText({ path: filePath });
        rawText = result.value;
      } else {
        // Plain text, CSV, TXT
        rawText = fs.readFileSync(filePath, 'utf-8');
      }

      // Clean up whitespace
      rawText = rawText.replace(/\s+/g, ' ').trim();

      if (!rawText || rawText.length < 10) {
        return 'Could not extract text from this document. Please try a different file format.';
      }

      console.log(`✅ Extracted ${rawText.length} characters from ${ext} file`);
      // Return up to 8000 chars — enough for full context without hitting token limits
      return rawText.substring(0, 8000);
    } catch (error) {
      console.error('File extraction error:', error);
      return 'Failed to read document. Please ensure the file is not corrupted.';
    }
  }

  isConfigured(): boolean {
    return !!(process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY);
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.generateResponse('test', '');
      return true;
    } catch {
      return false;
    }
  }
}

export const geminiService = new GeminiService();
