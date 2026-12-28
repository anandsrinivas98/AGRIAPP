import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { formatDiseaseName, getDiseaseKnowledge } from '../../services/diseaseKnowledge';

const prisma = new PrismaClient();

export interface ProcessedDiseaseDetection {
  id?: string;
  diseaseName: string;
  disease: string;
  severity: string;
  confidence: number;
  confidenceScore: number;
  description: string;
  symptoms: string[];
  treatment: {
    immediate: string[];
    preventive: string[];
    chemical: string[];
  };
  treatmentList: string[];
  prevention: string[];
  allPredictions: Array<{
    disease: string;
    rawDisease: string;
    confidence: number;
    severity: string;
    treatment: string;
    prevention: string;
  }>;
  imagePath?: string;
  cropType?: string;
  isHealthy: boolean;
  imageQuality?: {
    ok: boolean;
    warnings: string[];
    retake_guidance: string[];
    metrics: Record<string, number>;
  };
  isUncertain?: boolean;
  uncertaintyReason?: string | null;
  createdAt: Date;
}

export class DiseaseDetectionService {
  private readonly ML_SERVICE_URL = (process.env.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '');

  /**
   * Run real machine learning disease detection via the FastAPI ML microservice.
   */
  async detectDisease(userId: string, data: { imagePath?: string; cropType?: string; buffer?: Buffer; filename?: string }): Promise<ProcessedDiseaseDetection> {
    const { cropType } = data;
    let fileBuffer: Buffer;
    let filename = data.filename || 'plant_leaf.jpg';
    let localImagePath = data.imagePath || '';

    if (data.buffer) {
      fileBuffer = data.buffer;
    } else if (data.imagePath) {
      const resolvedPath = path.isAbsolute(data.imagePath) ? data.imagePath : path.resolve(process.cwd(), data.imagePath);
      if (!fs.existsSync(resolvedPath)) {
        throw new Error(`Image file not found at ${data.imagePath}`);
      }
      fileBuffer = fs.readFileSync(resolvedPath);
      filename = path.basename(resolvedPath);
      localImagePath = data.imagePath;
    } else {
      throw new Error('Image data or valid imagePath is required');
    }

    // Prepare FormData for the ML service
    const formData = new FormData();
    const mimeType = filename.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    const blob = new Blob([fileBuffer], { type: mimeType });
    formData.append('file', blob, filename);

    if (cropType) {
      formData.append('crop_type', cropType);
    }

    let mlResponseData: any;
    try {
      const mlUrl = `${this.ML_SERVICE_URL}/detect/disease`;
      const response = await fetch(mlUrl, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(30000)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`ML service error (${response.status}): ${errorText}`);
      }

      mlResponseData = await response.json();
    } catch (err: any) {
      console.error('Failed to communicate with ML service:', err.message);
      throw new Error(`Disease analysis engine error: ${err.message}`);
    }

    const rawDetected = mlResponseData.detected_disease || 'Tomato___healthy';
    const knowledge = getDiseaseKnowledge(rawDetected);
    const confidenceScore = typeof mlResponseData.confidence === 'number' ? mlResponseData.confidence : 0.85;
    const confidencePct = Math.round(confidenceScore * 100);

    // Map severity
    let severity = mlResponseData.severity || (knowledge.isHealthy ? 'NONE' : 'MEDIUM');
    if (knowledge.isHealthy) {
      severity = 'NONE';
    }

    // Format all top predictions
    const rawPredictions = Array.isArray(mlResponseData.all_predictions) ? mlResponseData.all_predictions : [];
    const formattedPredictions = rawPredictions.map((p: any) => ({
      disease: formatDiseaseName(p.disease),
      rawDisease: p.disease,
      confidence: Math.round((p.confidence || 0) * 100),
      severity: p.severity || 'Moderate',
      treatment: p.treatment || '',
      prevention: p.prevention || ''
    }));

    // Combine immediate and chemical treatments for linear lists
    const treatmentList = [
      ...knowledge.immediate,
      ...knowledge.chemical
    ];

    const treatmentObject = {
      immediate: knowledge.immediate,
      preventive: knowledge.preventive,
      chemical: knowledge.chemical
    };

    let savedRecordId: string | undefined;

    // Persist to database if userId provided
    if (userId) {
      try {
        const record = await prisma.diseaseDetection.create({
          data: {
            userId,
            imagePath: localImagePath || filename,
            cropType: cropType || knowledge.crop,
            diseaseName: knowledge.displayName,
            severity: severity.toUpperCase(),
            confidence: confidenceScore,
            treatment: treatmentObject as any
          }
        });
        savedRecordId = record.id;
      } catch (dbError: any) {
        console.warn('Could not save disease detection to DB:', dbError.message);
      }
    }

    return {
      id: savedRecordId,
      diseaseName: knowledge.displayName,
      disease: knowledge.displayName,
      severity,
      confidence: confidencePct,
      confidenceScore,
      description: knowledge.description,
      symptoms: knowledge.symptoms,
      treatment: treatmentObject,
      treatmentList: treatmentList.length > 0 ? treatmentList : (knowledge.isHealthy ? ['No treatment required.'] : ['Monitor plant health']),
      prevention: knowledge.preventive,
      allPredictions: formattedPredictions,
      imagePath: localImagePath,
      cropType: cropType || knowledge.crop,
      isHealthy: knowledge.isHealthy,
      imageQuality: mlResponseData.image_quality || undefined,
      isUncertain: Boolean(mlResponseData.is_uncertain),
      uncertaintyReason: mlResponseData.uncertainty_reason || null,
      createdAt: new Date()
    };
  }

  async getUserStats(userId: string) {
    const totalDetections = await prisma.diseaseDetection.count({
      where: { userId }
    });

    const recentDetections = await prisma.diseaseDetection.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    return {
      totalDetections,
      recentDetections
    };
  }

  async getUserDetections(userId: string, limit: number = 20) {
    return await prisma.diseaseDetection.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  }
}