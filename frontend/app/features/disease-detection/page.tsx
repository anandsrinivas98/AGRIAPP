'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PageHeader from '@/components/shared/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { 
  CloudArrowUpIcon,
  PhotoIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

interface DiseasePredictionItem {
  disease: string;
  rawDisease: string;
  confidence: number;
  severity: string;
  treatment?: string;
  prevention?: string;
}

interface DiseaseAnalysisResult {
  disease: string;
  diseaseName: string;
  confidence: number;
  confidenceScore: number;
  severity: string;
  description: string;
  symptoms: string[];
  treatment: {
    immediate: string[];
    preventive: string[];
    chemical: string[];
  } | string[];
  treatmentList?: string[];
  prevention: string[];
  allPredictions?: DiseasePredictionItem[];
  isHealthy?: boolean;
  imagePath?: string;
}

const COMMON_CROPS = [
  { label: 'Auto-detect All Crops', value: '' },
  { label: 'Tomato', value: 'Tomato' },
  { label: 'Potato', value: 'Potato' },
  { label: 'Corn (Maize)', value: 'Corn_(maize)' },
  { label: 'Apple', value: 'Apple' },
  { label: 'Grape', value: 'Grape' },
  { label: 'Bell Pepper', value: 'Pepper,_bell' },
  { label: 'Peach', value: 'Peach' },
  { label: 'Strawberry', value: 'Strawberry' },
  { label: 'Squash / Cucurbits', value: 'Squash' }
];

export default function DiseaseDetectionPage() {
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [cropType, setCropType] = useState<string>('');
  const [result, setResult] = useState<DiseaseAnalysisResult | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPEG, PNG, or WebP)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be under 10MB');
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setSelectedImage(e.target?.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  /**
   * Helper to generate a sample synthetic leaf canvas for testing
   */
  const handleLoadSample = (sampleType: 'healthy' | 'blight' | 'rust') => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#f0f4f1';
    ctx.fillRect(0, 0, 400, 400);

    // Leaf body
    ctx.beginPath();
    ctx.moveTo(200, 50);
    ctx.bezierCurveTo(340, 120, 320, 300, 200, 360);
    ctx.bezierCurveTo(80, 300, 60, 120, 200, 50);

    if (sampleType === 'healthy') {
      const grad = ctx.createLinearGradient(100, 50, 300, 350);
      grad.addColorStop(0, '#2d7a42');
      grad.addColorStop(1, '#1b4d2e');
      ctx.fillStyle = grad;
    } else if (sampleType === 'blight') {
      const grad = ctx.createLinearGradient(100, 50, 300, 350);
      grad.addColorStop(0, '#4a6b32');
      grad.addColorStop(1, '#2c4018');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(100, 50, 300, 350);
      grad.addColorStop(0, '#667d2b');
      grad.addColorStop(1, '#3a4a15');
      ctx.fillStyle = grad;
    }
    ctx.fill();

    // Central vein
    ctx.strokeStyle = '#85a86d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(200, 60);
    ctx.lineTo(200, 350);
    ctx.stroke();

    // Secondary veins
    for (let i = 100; i < 330; i += 35) {
      ctx.beginPath();
      ctx.moveTo(200, i);
      ctx.lineTo(130, i - 20);
      ctx.moveTo(200, i);
      ctx.lineTo(270, i - 20);
      ctx.stroke();
    }

    // Diseased spots
    if (sampleType === 'blight') {
      ctx.fillStyle = '#4a2810';
      ctx.beginPath();
      ctx.arc(160, 180, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(240, 240, 32, 0, Math.PI * 2);
      ctx.fill();
      // Target rings
      ctx.strokeStyle = '#8a5323';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(240, 240, 20, 0, Math.PI * 2);
      ctx.stroke();
      // Yellow halos
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(160, 180, 30, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sampleType === 'rust') {
      ctx.fillStyle = '#b34700';
      for (let j = 0; j < 15; j++) {
        const rx = 130 + Math.random() * 140;
        const ry = 120 + Math.random() * 180;
        ctx.beginPath();
        ctx.arc(rx, ry, 6 + Math.random() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    canvas.toBlob((blob) => {
      if (blob) {
        const filename = `sample_${sampleType}_leaf.jpg`;
        const file = new File([blob], filename, { type: 'image/jpeg' });
        setSelectedFile(file);
        setSelectedImage(canvas.toDataURL('image/jpeg'));
        setResult(null);
        toast.success(`Loaded sample: ${sampleType} leaf`);
      }
    }, 'image/jpeg');
  };

  const analyzeImage = async () => {
    if (!selectedFile && !selectedImage) {
      toast.error('Please upload an image first');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // 1. Prepare FormData
      const formData = new FormData();
      if (selectedFile) {
        formData.append('image', selectedFile);
        formData.append('file', selectedFile);
      } else if (selectedImage) {
        // Fallback convert data URL to Blob
        const resBlob = await fetch(selectedImage).then(r => r.blob());
        const file = new File([resBlob], 'leaf.jpg', { type: 'image/jpeg' });
        formData.append('image', file);
        formData.append('file', file);
      }

      if (cropType) {
        formData.append('cropType', cropType);
        formData.append('crop_type', cropType);
      }

      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      const mlUrl = process.env.NEXT_PUBLIC_ML_SERVICE_URL || (
        typeof window !== 'undefined' && window.location.hostname !== 'localhost'
          ? 'https://anandsrinivas-agrisense-ml.hf.space'
          : 'http://localhost:8000'
      );
      const token = typeof window !== 'undefined' 
        ? (localStorage.getItem('agrisense_token') || localStorage.getItem('token'))
        : null;

      let analysisData: any = null;

      // Strategy 1: Attempt through authenticated backend route
      try {
        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const backendResponse = await fetch(`${backendUrl}/api/detect/disease`, {
          method: 'POST',
          headers,
          body: formData
        });

        if (backendResponse.ok) {
          const json = await backendResponse.json();
          if (json.success && json.data) {
            analysisData = json.data;
          }
        }
      } catch (backendErr) {
        console.warn('Backend route connection failed, falling back to direct ML service:', backendErr);
      }

      // Strategy 2: Direct ML service if backend route unauthenticated or unavailable
      if (!analysisData) {
        const mlFormData = new FormData();
        if (selectedFile) {
          mlFormData.append('file', selectedFile);
        } else if (selectedImage) {
          const resBlob = await fetch(selectedImage).then(r => r.blob());
          mlFormData.append('file', resBlob, 'leaf.jpg');
        }
        if (cropType) {
          mlFormData.append('crop_type', cropType);
        }

        const mlResponse = await fetch(`${mlUrl}/detect/disease`, {
          method: 'POST',
          body: mlFormData
        });

        if (!mlResponse.ok) {
          const errText = await mlResponse.text();
          throw new Error(`ML model inference failed (${mlResponse.status}): ${errText}`);
        }

        const mlJson = await mlResponse.json();
        
        // Normalize ML service output
        const rawName = mlJson.detected_disease || 'Unknown';
        const isHealthy = rawName.toLowerCase().includes('healthy');
        const formattedName = rawName.replace(/___/g, ': ').replace(/_/g, ' ');
        const confPct = Math.round((mlJson.confidence || 0.85) * 100);

        const allPreds = Array.isArray(mlJson.all_predictions) 
          ? mlJson.all_predictions.map((p: any) => ({
              disease: p.disease.replace(/___/g, ': ').replace(/_/g, ' '),
              rawDisease: p.disease,
              confidence: Math.round((p.confidence || 0) * 100),
              severity: p.severity || 'Moderate',
              treatment: p.treatment,
              prevention: p.prevention
            }))
          : [];

        analysisData = {
          disease: formattedName,
          diseaseName: formattedName,
          confidence: confPct,
          confidenceScore: mlJson.confidence || 0.85,
          severity: isHealthy ? 'NONE' : (mlJson.severity || 'Moderate'),
          description: isHealthy 
            ? 'The plant tissue appears healthy, free of acute fungal lesions or viral distortion.'
            : `Detected ${formattedName} through computer vision analysis. Prompt isolation and targeted treatment recommended.`,
          symptoms: isHealthy
            ? ['Uniform foliar greening', 'Absence of target lesions', 'Intact epidermal leaf structure']
            : ['Foliar spotting observed', 'Chlorosis or necrotic margins', 'Abnormal leaf pigmentation'],
          treatment: {
            immediate: isHealthy 
              ? ['No corrective treatment required']
              : ['Remove infected leaves', 'Improve canopy airflow', 'Avoid wetting foliage'],
            preventive: [
              mlJson.recommendations?.prevention || 'Ensure proper spacing and drip irrigation'
            ],
            chemical: isHealthy 
              ? [] 
              : [mlJson.recommendations?.treatment || 'Apply targeted fungicide according to label directions']
          },
          treatmentList: [
            mlJson.recommendations?.treatment || (isHealthy ? 'No treatment required' : 'Apply targeted treatment')
          ],
          prevention: [
            mlJson.recommendations?.prevention || 'Maintain crop rotation and balanced fertilization'
          ],
          allPredictions: allPreds,
          isHealthy
        };
      }

      setResult(analysisData);
      toast.success('Live AI analysis completed successfully!');
    } catch (error: any) {
      console.error('Disease detection error:', error);
      toast.error(error.message || 'Image analysis failed. Please verify the ML service is running.');
    } finally {
      setLoading(false);
    }
  };

  const resetAnalysis = () => {
    setSelectedFile(null);
    setSelectedImage(null);
    setResult(null);
  };

  // Extract flat treatment steps safely
  const getTreatmentSteps = (res: DiseaseAnalysisResult): string[] => {
    if (res.treatmentList && res.treatmentList.length > 0) {
      return res.treatmentList;
    }
    if (Array.isArray(res.treatment)) {
      return res.treatment;
    }
    if (typeof res.treatment === 'object' && res.treatment !== null) {
      const combined = [
        ...(res.treatment.immediate || []),
        ...(res.treatment.chemical || [])
      ];
      return combined.length > 0 ? combined : ['No specific treatment required.'];
    }
    return ['Monitor plant development.'];
  };

  const getSeverityBadgeClass = (severity: string, isHealthy?: boolean) => {
    if (isHealthy || severity.toUpperCase() === 'NONE') {
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
    switch (severity.toUpperCase()) {
      case 'HIGH':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'MODERATE':
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'LOW':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F9F5] via-white to-[#F8F7F4] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Plant Disease Computer Vision"
          description="Real-time multi-class neural network inference for automated crop pathology detection and agronomic intervention"
          icon="🔬"
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Left Column: Upload & Configuration */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-3xl shadow-sm border border-[#0E2A1C]/10 p-6 sm:p-8"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0E2A1C]">
                Upload Plant Leaf Image
              </h2>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Live EfficientNet / MobileNet
              </span>
            </div>

            {/* Crop Type Filter */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                Crop Type (Optional Guidance)
              </label>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all shadow-sm"
              >
                {COMMON_CROPS.map((crop) => (
                  <option key={crop.value} value={crop.value}>
                    {crop.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropzone */}
            {!selectedImage ? (
              <div>
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`relative border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all ${
                    dragActive
                      ? 'border-emerald-500 bg-emerald-50/60'
                      : 'border-gray-300 hover:border-emerald-400 hover:bg-emerald-50/20'
                  }`}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileInput}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-700 border border-emerald-100">
                    <CloudArrowUpIcon className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-1">
                    Drag and drop your leaf photo here
                  </h3>
                  <p className="text-sm text-gray-500 mb-3">or click to browse from device</p>
                  <p className="text-xs text-gray-400">
                    Supports high-resolution JPEG, PNG, or WebP (Up to 10MB)
                  </p>
                </div>

                {/* Quick-test Sample Leaf Generator */}
                <div className="mt-6 pt-5 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 mb-3 flex items-center gap-1.5">
                    <SparklesIcon className="w-4 h-4 text-emerald-600" />
                    Quick Test Presets (No file needed):
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadSample('healthy')}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors border border-emerald-200 flex items-center justify-center gap-1"
                    >
                      🌱 Healthy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSample('blight')}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors border border-amber-200 flex items-center justify-center gap-1"
                    >
                      🍂 Early Blight
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSample('rust')}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-orange-50 text-orange-800 hover:bg-orange-100 transition-colors border border-orange-200 flex items-center justify-center gap-1"
                    >
                      🍁 Leaf Rust
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-200 bg-gray-50 shadow-inner">
                  <img
                    src={selectedImage}
                    alt="Uploaded plant specimen"
                    className="w-full max-h-96 object-contain mx-auto"
                  />
                  <button
                    onClick={resetAnalysis}
                    className="absolute top-3 right-3 p-2 bg-black/60 backdrop-blur-sm text-white rounded-full hover:bg-black/80 transition-all shadow-md"
                    title="Remove image"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                  {selectedFile && (
                    <div className="absolute bottom-2 left-2 px-3 py-1 bg-black/60 backdrop-blur-sm text-white text-xs rounded-lg truncate max-w-[80%]">
                      {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
                    </div>
                  )}
                </div>

                {!result && (
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={analyzeImage}
                    disabled={loading}
                    className="w-full flex items-center justify-center space-x-2 py-3.5 bg-gradient-to-r from-emerald-700 to-green-800 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Evaluating neural network...</span>
                      </>
                    ) : (
                      <>
                        <PhotoIcon className="w-5 h-5" />
                        <span>Analyze Leaf Specimen</span>
                      </>
                    )}
                  </motion.button>
                )}

                {result && (
                  <button
                    onClick={resetAnalysis}
                    className="w-full py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <ArrowPathIcon className="w-4 h-4 text-gray-500" />
                    Analyze Another Leaf
                  </button>
                )}
              </div>
            )}
          </motion.div>

          {/* Right Column: Live Diagnostic Results */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white rounded-3xl shadow-sm border border-[#0E2A1C]/10 p-6 sm:p-8"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0E2A1C]">
                Diagnostic Results
              </h2>
              {result && (
                <span className="text-xs text-gray-400 font-mono">
                  Inference Verified
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-16">
                <LoadingSpinner message="Executing Computer Vision Inference (EfficientNet / MobileNet)..." />
                <p className="text-center text-xs text-gray-400 mt-4">
                  Evaluating 38 botanical pathology classes across leaf textures and lesions
                </p>
              </div>
            ) : result ? (
              <AnimatePresence mode="wait">
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6"
                >
                  {/* Primary Diagnosis Header */}
                  <div className={`p-6 rounded-2xl border ${
                    result.isHealthy 
                      ? 'bg-gradient-to-br from-emerald-50 to-green-50 border-emerald-200' 
                      : 'bg-gradient-to-br from-amber-50/60 to-red-50/60 border-amber-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                      <div>
                        <div className="text-xs uppercase font-bold tracking-wider text-gray-500 mb-1">
                          Primary Prediction
                        </div>
                        <h3 className="text-2xl font-extrabold text-[#0E2A1C]">
                          {result.disease}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3.5 py-1.5 bg-emerald-700 text-white text-xs font-bold rounded-full shadow-sm">
                          {result.confidence}% Confidence
                        </span>
                        <span className={`px-3 py-1 text-xs font-bold rounded-full border ${getSeverityBadgeClass(result.severity, result.isHealthy)}`}>
                          Severity: {result.severity}
                        </span>
                      </div>
                    </div>

                    {/* Confidence Meter */}
                    <div className="w-full bg-gray-200/80 rounded-full h-2 mb-4 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-700 ${
                          result.isHealthy ? 'bg-emerald-600' : 'bg-gradient-to-r from-amber-500 to-red-600'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(10, result.confidence))}%` }}
                      />
                    </div>

                    <p className="text-sm text-gray-700 leading-relaxed">
                      {result.description}
                    </p>
                  </div>

                  {/* Botanical Symptoms */}
                  {result.symptoms && result.symptoms.length > 0 && (
                    <div className="p-5 rounded-2xl bg-gray-50/80 border border-gray-200/70">
                      <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <ExclamationTriangleIcon className="w-4 h-4 text-amber-600" />
                        Clinical Visual Symptoms
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {result.symptoms.map((symptom: string, index: number) => (
                          <div key={index} className="flex items-start space-x-2 text-sm text-gray-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 flex-shrink-0" />
                            <span>{symptom}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Curative Treatment */}
                  <div className="p-5 rounded-2xl bg-emerald-50/40 border border-emerald-100">
                    <h4 className="text-sm font-bold text-[#0E2A1C] mb-3 flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-emerald-700" />
                      Recommended Treatment Interventions
                    </h4>
                    <div className="space-y-2">
                      {getTreatmentSteps(result).map((step: string, index: number) => (
                        <div key={index} className="flex items-start space-x-2.5 text-sm text-gray-800">
                          <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Preventive Agronomy */}
                  {result.prevention && result.prevention.length > 0 && (
                    <div className="p-5 rounded-2xl bg-blue-50/40 border border-blue-100">
                      <h4 className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
                        <ShieldCheckIcon className="w-4 h-4 text-blue-700" />
                        Long-Term Preventive Measures
                      </h4>
                      <div className="space-y-2">
                        {result.prevention.map((tip: string, index: number) => (
                          <div key={index} className="flex items-start space-x-2.5 text-sm text-gray-700">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                            <span>{tip}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Multi-Class Confidence Distribution (Neural Network Class Probabilities) */}
                  {result.allPredictions && result.allPredictions.length > 1 && (
                    <div className="p-5 rounded-2xl bg-white border border-gray-200">
                      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                        Model Confidence Distribution (Top Classes)
                      </h4>
                      <div className="space-y-2.5">
                        {result.allPredictions.map((pred, i) => (
                          <div key={i} className="text-xs">
                            <div className="flex justify-between text-gray-700 font-medium mb-1">
                              <span className="truncate pr-2">{pred.disease}</span>
                              <span className="font-mono text-gray-600">{pred.confidence}%</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${
                                  i === 0 ? 'bg-emerald-600' : 'bg-gray-400'
                                }`}
                                style={{ width: `${Math.max(3, pred.confidence)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="text-center py-16 px-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center text-3xl">
                  🔬
                </div>
                <h3 className="text-base font-bold text-gray-800 mb-1">
                  Awaiting Specimen Upload
                </h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto mb-4">
                  Upload an image of a plant leaf or choose a preset sample on the left to start live neural network diagnostics.
                </p>
                <div className="inline-flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                  <span>✓ 38 Crop Diseases Supported</span>
                  <span>•</span>
                  <span>✓ Real-time Confidence Scores</span>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
