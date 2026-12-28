import { Router } from 'express';
import { auth } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { DiseaseDetectionService } from '../core/services/DiseaseDetectionService';

const router = Router();
const diseaseDetectionService = new DiseaseDetectionService();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'));
    }
  },
});

/**
 * Validate image magic bytes to guard against disguised executables
 */
function isMagicImage(filePath: string): boolean {
  try {
    const buffer = Buffer.alloc(12);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    // JPEG: FF D8 FF
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) return true;
    // WEBP: RIFF .... WEBP
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return true;

    return false;
  } catch {
    return false;
  }
}

/**
 * @swagger
 * /api/detect/disease:
 *   post:
 *     summary: Detect plant disease from image using computer vision
 *     tags: [Disease Detection]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *               cropType:
 *                 type: string
 *     responses:
 *       200:
 *         description: Real disease detection results with clinical agronomy guidance
 */
router.post('/disease', auth, upload.single('image'), async (req, res): Promise<void> => {
  const imagePath = req.file?.path;

  try {
    const { cropType } = req.body;
    
    if (!imagePath || !isMagicImage(imagePath)) {
      if (imagePath && fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
      res.status(400).json({ success: false, message: 'Image is required and must be a valid JPEG, PNG, or WebP file' });
      return;
    }
    
    const userId = (req as any).user?.userId || '';
    const detection = await diseaseDetectionService.detectDisease(userId, {
      imagePath,
      cropType: typeof cropType === 'string' && cropType.trim() ? cropType.trim() : undefined
    });
    
    res.json({
      success: true,
      data: {
        diseaseName: detection.diseaseName,
        disease: detection.disease,
        severity: detection.severity,
        confidence: detection.confidence,
        confidenceScore: detection.confidenceScore,
        description: detection.description,
        symptoms: detection.symptoms,
        treatment: detection.treatment,
        treatmentList: detection.treatmentList,
        prevention: detection.prevention,
        allPredictions: detection.allPredictions,
        isHealthy: detection.isHealthy,
        imageQuality: detection.imageQuality,
        isUncertain: detection.isUncertain,
        uncertaintyReason: detection.uncertaintyReason,
        imagePath: imagePath.replace(/\\/g, '/')
      }
    });
  } catch (error: any) {
    if (imagePath && fs.existsSync(imagePath)) {
      try { fs.unlinkSync(imagePath); } catch { /* ignore cleanup failure */ }
    }
    console.error('Error during disease detection:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Disease detection processing failed'
    });
  }
});

export default router;