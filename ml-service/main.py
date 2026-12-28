"""
AgriSense ML Service
FastAPI-based machine learning inference service for crop recommendations,
yield predictions, and disease detection.
"""

from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response
import uvicorn
from typing import Optional
import numpy as np
from datetime import datetime
import os

from models.crop_recommender import CropRecommender
from models.yield_predictor import YieldPredictor
from models.disease_detector import DiseaseDetector
from schemas.requests import (
    CropRecommendationRequest,
    YieldPredictionRequest
)
from schemas.responses import (
    CropRecommendationResponse,
    YieldPredictionResponse,
    DiseaseDetectionResponse,
    DiseasePrediction
)
from utils.image_processor import ImageProcessor
from utils.logger import setup_logger

# Setup logging
logger = setup_logger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="AgriSense ML Service",
    description="Machine Learning inference service for agricultural predictions",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5000",
        "https://agriapp-one.vercel.app",
        "https://agriapp-k3jd.onrender.com",
        os.getenv("FRONTEND_URL", ""),
        os.getenv("BACKEND_URL", ""),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ML models
crop_recommender = CropRecommender()
yield_predictor = YieldPredictor()
disease_detector = DiseaseDetector()
image_processor = ImageProcessor()

# Malicious scanner reconnaissance patterns
SCANNER_PATTERNS = (
    "/.env", "/.git", "/actuator", "/debug/", "/phpinfo", "/composer.json",
    "/package.json", "/docker-compose", "/terraform", "/storage/logs",
    "/.ds_store", "/.npmrc", "/backup.", "/appsettings.json", "/runtime-config",
    "/config.js", "/env.js", "/laravel", "/api_data.json"
)

@app.middleware("http")
async def security_scan_filter(request: Request, call_next):
    # Fast reject known reconnaissance paths
    raw_path = request.url.path.lower()
    if any(pattern in raw_path for pattern in SCANNER_PATTERNS) or raw_path.endswith((".php", ".bak", ".old", ".save", ".tfstate", ".zip")):
        return Response(status_code=404, content="Not Found")
    
    # Fast reject query string parameter spam / buffer overflow probes
    if len(request.url.query) > 1024:
        return Response(status_code=400, content="Bad Request")
        
    return await call_next(request)

async def verify_api_key(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    authorization: Optional[str] = Header(None)
):
    """Optional API key verification if ML_API_KEY environment variable is configured"""
    expected_key = os.getenv("ML_API_KEY")
    if not expected_key:
        return
    
    token = x_api_key
    if not token and authorization:
        parts = authorization.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            token = parts[1]
    
    if token != expected_key:
        raise HTTPException(status_code=401, detail="Unauthorized: Invalid or missing API key")


@app.on_event("startup")
async def startup_event():
    """Initialize ML models on startup"""
    logger.info("Starting AgriSense ML Service...")
    
    # Load models
    await crop_recommender.load_model()
    await yield_predictor.load_model()
    await disease_detector.load_model()
    
    logger.info("ML Service started successfully!")

@app.get("/robots.txt", response_class=PlainTextResponse, include_in_schema=False)
async def robots_txt():
    """Instruct web crawlers and indexers not to crawl this API service"""
    return "User-agent: *\nDisallow: /\n"

@app.get("/sitemap.xml", response_class=PlainTextResponse, include_in_schema=False)
async def sitemap_xml():
    """Empty sitemap to satisfy web crawlers"""
    return "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"></urlset>\n"

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "AgriSense ML Service is running",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat(),
        "status": "healthy"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "models": {
            "crop_recommender": crop_recommender.is_loaded,
            "yield_predictor": yield_predictor.is_loaded,
            "disease_detector": disease_detector.is_loaded
        },
        "timestamp": datetime.now().isoformat()
    }

@app.post("/recommend/crop", response_model=CropRecommendationResponse, dependencies=[Depends(verify_api_key)])
async def recommend_crops(request: CropRecommendationRequest):
    """
    Get crop recommendations based on soil and environmental conditions
    
    Args:
        request: Crop recommendation parameters
        
    Returns:
        CropRecommendationResponse: Ranked crop recommendations with metadata
    """
    try:
        logger.info(f"Processing crop recommendation request: {request.dict()}")
        
        # Prepare input features
        features = np.array([[
            request.N,
            request.P,
            request.K,
            request.pH,
            request.temperature,
            request.humidity,
            request.rainfall
        ]])
        
        # Get recommendations
        recommendations = await crop_recommender.predict(
            features=features,
            season='monsoon',  # Default season
            market_demand='high',
            area=1.0,
            irrigation_method='drip',
            location=request.location
        )
        
        logger.info(f"Generated {len(recommendations)} crop recommendations")
        
        # Format recommendations for response
        formatted_recs = []
        all_reasons = []
        
        for rec in recommendations[:5]:  # Top 5 recommendations
            formatted_recs.append({
                "crop": rec["crop"],
                "confidence": rec["confidence"],
                "yield_estimate": f"{rec.get('expected_yield', 0):.1f} quintals/acre",
                "profit_potential": "High" if rec.get("expected_profit", 0) > 10000 else "Medium"
            })
            
            # Collect reasons from first recommendation
            if rec == recommendations[0] and "reasons" in rec:
                all_reasons = rec["reasons"]
        
        # Default reasons if none provided
        if not all_reasons:
            all_reasons = [
                "Soil nutrient levels are suitable for these crops",
                "Weather conditions favor these crop types",
                "Good market demand expected"
            ]
        
        return {
            "success": True,
            "recommendations": formatted_recs,
            "reasons": all_reasons,
            "metadata": {
                "timestamp": datetime.now().isoformat(),
                "model_version": "1.0.0"
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in crop recommendation: {str(e)}")
        raise HTTPException(status_code=500, detail="Crop recommendation processing failed. Please check inputs.")

@app.post("/predict/yield", response_model=YieldPredictionResponse, dependencies=[Depends(verify_api_key)])
async def predict_yield(request: YieldPredictionRequest):
    """
    Predict crop yield based on historical and environmental data
    
    Args:
        request: Yield prediction parameters
        
    Returns:
        YieldPredictionResponse: Yield prediction with confidence interval
    """
    try:
        logger.info(f"Processing yield prediction request for crop: {request.crop}")
        
        # Prepare input features with enhanced parameters
        features = {
            "crop": request.crop,
            "area": request.area,
            "rainfall": request.rainfall,
            "temperature": request.temperature,
            "N": request.N or 0,
            "P": request.P or 0,
            "K": request.K or 0,
            "pH": request.pH or 7.0,
            "humidity": request.humidity or 65,
            "organic_matter": request.organic_matter or 2.0,
            "irrigation_method": request.irrigation_method or "traditional",
            "fertilizer_usage": request.fertilizer_usage or 0,
            "pesticide_usage": request.pesticide_usage or 0,
            "farming_experience": request.farming_experience or 1,
            "historical_yields": request.historical_yields or []
        }
        
        # Get prediction
        prediction = await yield_predictor.predict(features)
        
        logger.info(f"Predicted yield: {prediction['predicted_yield']}")
        
        return {
            "success": True,
            "predicted_yield": prediction["predicted_yield"],
            "unit": prediction["unit"],
            "confidence": prediction["confidence"],
            "confidence_interval": prediction["confidence_interval"],
            "factors": prediction.get("factors", {}),
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in yield prediction: {str(e)}")
        raise HTTPException(status_code=500, detail="Yield prediction processing failed. Please check inputs.")

@app.post("/detect/disease", response_model=DiseaseDetectionResponse, dependencies=[Depends(verify_api_key)])
async def detect_disease(
    file: UploadFile = File(...),
    crop_type: Optional[str] = None
):
    """
    Detect plant diseases from uploaded images
    
    Args:
        file: Uploaded image file
        crop_type: Optional crop type for better accuracy
        
    Returns:
        DiseaseDetectionResponse: Disease detection results with treatment recommendations
    """
    try:
        logger.info(f"Processing disease detection for file: {file.filename}")
        
        # Validate file type
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
        
        # Validate file size (max 5MB)
        MAX_FILE_SIZE = 5 * 1024 * 1024
        image_data = await file.read()
        if len(image_data) > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="Image file exceeds 5MB size limit")
            
        image_quality = await image_processor.assess_image_quality(image_data)
        processed_image = await image_processor.process_image(image_data)
        
        # Detect disease
        detection_result = await disease_detector.predict(
            image=processed_image,
            crop_type=crop_type
        )

        raw_confidence = float(detection_result["confidence"])
        quality_ok = bool(image_quality.get("ok", True))
        low_conf = raw_confidence < 0.60
        is_uncertain = (not quality_ok) or low_conf

        reasons = []
        if not quality_ok:
            reasons.extend(image_quality.get("retake_guidance", []))
        if low_conf:
            reasons.append("Model confidence is below 60%. Retake a clearer daylight photo or consult a local agronomist.")
        uncertainty_reason = " ".join(reasons) if reasons else None

        # Prevent misleadingly high confidence scores on severely blurred/dark/blank images
        display_confidence = min(raw_confidence, 0.49) if not quality_ok else raw_confidence
        display_severity = (
            "Uncertain"
            if (not quality_ok and "healthy" not in detection_result["detected_disease"].lower())
            else detection_result["severity"]
        )
        
        logger.info(
            f"Detected disease: {detection_result['detected_disease']} "
            f"raw_conf={raw_confidence} display_conf={display_confidence} "
            f"quality_ok={quality_ok} warnings={image_quality.get('warnings')}"
        )
        
        return DiseaseDetectionResponse(
            success=True,
            detected_disease=detection_result["detected_disease"],
            confidence=round(display_confidence, 6),
            severity=display_severity,
            all_predictions=[
                DiseasePrediction(**p) for p in detection_result["all_predictions"]
            ],
            recommendations=detection_result["recommendations"],
            image_quality=image_quality,
            is_uncertain=is_uncertain,
            uncertainty_reason=uncertainty_reason,
            timestamp=detection_result.get("timestamp", datetime.now().isoformat())
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in disease detection: {str(e)}")
        raise HTTPException(status_code=500, detail="Disease detection failed. Please ensure a valid image was provided.")

@app.get("/models/status")
async def get_models_status():
    """Get status of all ML models"""
    return {
        "crop_recommender": {
            "loaded": crop_recommender.is_loaded,
            "model_path": crop_recommender.model_path,
            "last_updated": crop_recommender.last_updated
        },
        "yield_predictor": {
            "loaded": yield_predictor.is_loaded,
            "model_path": yield_predictor.model_path,
            "last_updated": yield_predictor.last_updated
        },
        "disease_detector": {
            "loaded": disease_detector.is_loaded,
            "model_path": disease_detector.model_path,
            "last_updated": disease_detector.last_updated
        }
    }

@app.post("/models/reload")
async def reload_models(x_internal_secret: Optional[str] = Header(None, alias="X-Internal-Secret")):
    """Reload all ML models (Protected internal endpoint)"""
    expected_secret = os.getenv("INTERNAL_SERVICE_SECRET")
    if expected_secret and x_internal_secret != expected_secret:
        raise HTTPException(status_code=403, detail="Unauthorized access to model reload")
    try:
        await crop_recommender.load_model()
        await yield_predictor.load_model()
        await disease_detector.load_model()
        
        return {"message": "All models reloaded successfully"}
    except Exception as e:
        logger.error(f"Error reloading models: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to reload models")

if __name__ == "__main__":
    port = int(os.getenv("PORT", 7860))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=False,
        log_level="info"
    )