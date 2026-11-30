"""
Crop Recommendation Model (42 Crops + Location-Aware)
Provides AI-powered crop recommendations using an ensemble trained on the
Hugging Face Crop Recommendation benchmark augmented with ICAR regional crops.
Includes agro-climatic location matching for Indian states and districts.
"""

import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional, Union
import joblib
import os
from pathlib import Path
from datetime import datetime
import logging
import re

logger = logging.getLogger(__name__)

class CropRecommender:
    """
    42-Crop recommendation model using machine learning to suggest optimal crops
    based on soil nutrients, environmental conditions, and location-aware agro-climatic zones.
    """
    
    MODEL_PATH = Path(__file__).parent / "crop_recommender.pkl"

    def __init__(self):
        self.model = None
        self.scaler = None
        self.label_encoder = None
        self.is_loaded = False
        self.model_path = str(self.MODEL_PATH)
        self.last_updated = None
        
        # Comprehensive 42-Crop Database
        self.crop_database = {
            "rice": {
                "name": "Rice (Paddy)",
                "season": ["monsoon", "winter"],
                "water_requirement": "high",
                "soil_ph": [5.5, 7.5],
                "temperature": [20, 35],
                "market_demand": "high",
                "sustainability_score": 0.70,
                "profit_margin": 0.28,
                "base_yield": 25,
                "regions": ["all", "karnataka", "west bengal", "punjab", "tamil nadu", "andhra pradesh", "bihar", "odisha", "kerala", "uttar pradesh"]
            },
            "wheat": {
                "name": "Wheat",
                "season": ["winter", "spring"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.5],
                "temperature": [12, 25],
                "market_demand": "high",
                "sustainability_score": 0.80,
                "profit_margin": 0.32,
                "base_yield": 22,
                "regions": ["punjab", "haryana", "uttar pradesh", "madhya pradesh", "rajasthan", "bihar", "gujarat"]
            },
            "maize": {
                "name": "Maize (Corn)",
                "season": ["summer", "monsoon", "winter"],
                "water_requirement": "medium",
                "soil_ph": [5.8, 7.2],
                "temperature": [18, 32],
                "market_demand": "high",
                "sustainability_score": 0.75,
                "profit_margin": 0.30,
                "base_yield": 32,
                "regions": ["all", "karnataka", "andhra pradesh", "telangana", "bihar", "rajasthan", "madhya pradesh"]
            },
            "cotton": {
                "name": "Cotton",
                "season": ["summer", "monsoon"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 8.0],
                "temperature": [24, 38],
                "market_demand": "high",
                "sustainability_score": 0.65,
                "profit_margin": 0.38,
                "base_yield": 10,
                "regions": ["gujarat", "maharashtra", "telangana", "andhra pradesh", "punjab", "haryana", "karnataka"]
            },
            "sugarcane": {
                "name": "Sugarcane",
                "season": ["monsoon", "winter", "summer"],
                "water_requirement": "very_high",
                "soil_ph": [6.0, 7.8],
                "temperature": [22, 36],
                "market_demand": "high",
                "sustainability_score": 0.65,
                "profit_margin": 0.35,
                "base_yield": 360,
                "regions": ["uttar pradesh", "maharashtra", "karnataka", "tamil nadu", "bihar", "andhra pradesh", "gujarat"]
            },
            "soybean": {
                "name": "Soybean",
                "season": ["monsoon"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.2],
                "temperature": [20, 32],
                "market_demand": "high",
                "sustainability_score": 0.88,
                "profit_margin": 0.34,
                "base_yield": 16,
                "regions": ["madhya pradesh", "maharashtra", "rajasthan", "karnataka", "telangana"]
            },
            "groundnut": {
                "name": "Groundnut (Peanut)",
                "season": ["summer", "monsoon"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.2],
                "temperature": [22, 33],
                "market_demand": "high",
                "sustainability_score": 0.82,
                "profit_margin": 0.40,
                "base_yield": 14,
                "regions": ["gujarat", "andhra pradesh", "tamil nadu", "karnataka", "rajasthan", "maharashtra"]
            },
            "tomato": {
                "name": "Tomato",
                "season": ["winter", "spring", "monsoon"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.0],
                "temperature": [16, 28],
                "market_demand": "high",
                "sustainability_score": 0.72,
                "profit_margin": 0.45,
                "base_yield": 220,
                "regions": ["karnataka", "andhra pradesh", "madhya pradesh", "maharashtra", "odisha", "gujarat"]
            },
            "potato": {
                "name": "Potato",
                "season": ["winter"],
                "water_requirement": "medium",
                "soil_ph": [5.0, 6.5],
                "temperature": [14, 24],
                "market_demand": "high",
                "sustainability_score": 0.75,
                "profit_margin": 0.36,
                "base_yield": 160,
                "regions": ["uttar pradesh", "west bengal", "bihar", "gujarat", "punjab", "karnataka", "himachal pradesh"]
            },
            "onion": {
                "name": "Onion",
                "season": ["winter", "spring", "monsoon"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.5],
                "temperature": [15, 28],
                "market_demand": "high",
                "sustainability_score": 0.80,
                "profit_margin": 0.42,
                "base_yield": 130,
                "regions": ["maharashtra", "karnataka", "madhya pradesh", "gujarat", "rajasthan", "bihar"]
            },
            "mustard": {
                "name": "Mustard (Rapeseed)",
                "season": ["winter"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.5],
                "temperature": [12, 25],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.36,
                "base_yield": 12,
                "regions": ["rajasthan", "haryana", "madhya pradesh", "uttar pradesh", "west bengal", "punjab"]
            },
            "tea": {
                "name": "Tea",
                "season": ["monsoon", "summer"],
                "water_requirement": "high",
                "soil_ph": [4.5, 5.8],
                "temperature": [15, 30],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.42,
                "base_yield": 18,
                "regions": ["assam", "west bengal", "kerala", "tamil nadu", "himachal pradesh", "karnataka"]
            },
            "coffee": {
                "name": "Coffee",
                "season": ["monsoon", "winter"],
                "water_requirement": "high",
                "soil_ph": [5.0, 6.5],
                "temperature": [15, 28],
                "market_demand": "high",
                "sustainability_score": 0.88,
                "profit_margin": 0.48,
                "base_yield": 8,
                "regions": ["karnataka", "kerala", "tamil nadu", "andhra pradesh"]
            },
            "turmeric": {
                "name": "Turmeric",
                "season": ["monsoon", "summer"],
                "water_requirement": "medium",
                "soil_ph": [5.5, 7.5],
                "temperature": [20, 35],
                "market_demand": "high",
                "sustainability_score": 0.90,
                "profit_margin": 0.46,
                "base_yield": 45,
                "regions": ["telangana", "maharashtra", "tamil nadu", "andhra pradesh", "karnataka", "odisha"]
            },
            "ginger": {
                "name": "Ginger",
                "season": ["monsoon", "summer"],
                "water_requirement": "high",
                "soil_ph": [5.5, 6.8],
                "temperature": [19, 32],
                "market_demand": "high",
                "sustainability_score": 0.88,
                "profit_margin": 0.45,
                "base_yield": 55,
                "regions": ["kerala", "karnataka", "assam", "meghalaya", "odisha", "west bengal"]
            },
            "sorghum": {
                "name": "Sorghum (Jowar)",
                "season": ["monsoon", "winter"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.8],
                "temperature": [24, 35],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.32,
                "base_yield": 12,
                "regions": ["maharashtra", "karnataka", "rajasthan", "andhra pradesh", "madhya pradesh"]
            },
            "pearl_millet": {
                "name": "Pearl Millet (Bajra)",
                "season": ["monsoon", "summer"],
                "water_requirement": "very_low",
                "soil_ph": [6.5, 8.2],
                "temperature": [28, 40],
                "market_demand": "medium",
                "sustainability_score": 0.90,
                "profit_margin": 0.30,
                "base_yield": 10,
                "regions": ["rajasthan", "gujarat", "haryana", "uttar pradesh", "maharashtra"]
            },
            "finger_millet": {
                "name": "Finger Millet (Ragi)",
                "season": ["monsoon", "winter"],
                "water_requirement": "low",
                "soil_ph": [5.5, 7.2],
                "temperature": [20, 32],
                "market_demand": "high",
                "sustainability_score": 0.88,
                "profit_margin": 0.35,
                "base_yield": 14,
                "regions": ["karnataka", "tamil nadu", "andhra pradesh", "odisha", "uttarakhand"]
            },
            "sunflower": {
                "name": "Sunflower",
                "season": ["summer", "winter", "monsoon"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.5],
                "temperature": [20, 32],
                "market_demand": "high",
                "sustainability_score": 0.78,
                "profit_margin": 0.36,
                "base_yield": 9,
                "regions": ["karnataka", "andhra pradesh", "maharashtra", "bihar", "punjab"]
            },
            "sesame": {
                "name": "Sesame (Til)",
                "season": ["summer", "monsoon"],
                "water_requirement": "low",
                "soil_ph": [5.8, 7.4],
                "temperature": [25, 35],
                "market_demand": "high",
                "sustainability_score": 0.80,
                "profit_margin": 0.40,
                "base_yield": 5,
                "regions": ["gujarat", "west bengal", "rajasthan", "tamil nadu", "madhya pradesh"]
            },
            "tobacco": {
                "name": "Tobacco",
                "season": ["winter", "monsoon"],
                "water_requirement": "medium",
                "soil_ph": [5.8, 7.0],
                "temperature": [20, 32],
                "market_demand": "high",
                "sustainability_score": 0.60,
                "profit_margin": 0.45,
                "base_yield": 14,
                "regions": ["andhra pradesh", "gujarat", "karnataka", "bihar", "tamil nadu"]
            },
            "rubber": {
                "name": "Natural Rubber",
                "season": ["monsoon", "winter"],
                "water_requirement": "very_high",
                "soil_ph": [4.5, 6.0],
                "temperature": [24, 34],
                "market_demand": "high",
                "sustainability_score": 0.72,
                "profit_margin": 0.42,
                "base_yield": 18,
                "regions": ["kerala", "tamil nadu", "karnataka", "tripura", "assam"]
            },
            "garlic": {
                "name": "Garlic",
                "season": ["winter", "spring"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.5],
                "temperature": [14, 25],
                "market_demand": "high",
                "sustainability_score": 0.75,
                "profit_margin": 0.48,
                "base_yield": 45,
                "regions": ["madhya pradesh", "gujarat", "rajasthan", "uttar pradesh", "punjab"]
            },
            "cowpea": {
                "name": "Cowpea (Lobia)",
                "season": ["monsoon", "summer"],
                "water_requirement": "low",
                "soil_ph": [5.5, 7.2],
                "temperature": [22, 35],
                "market_demand": "medium",
                "sustainability_score": 0.88,
                "profit_margin": 0.32,
                "base_yield": 8,
                "regions": ["all", "karnataka", "rajasthan", "gujarat", "maharashtra", "punjab"]
            },
            "chickpea": {
                "name": "Chickpea (Gram)",
                "season": ["winter"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.8],
                "temperature": [15, 26],
                "market_demand": "high",
                "sustainability_score": 0.92,
                "profit_margin": 0.38,
                "base_yield": 11,
                "regions": ["madhya pradesh", "maharashtra", "rajasthan", "uttar pradesh", "karnataka", "andhra pradesh"]
            },
            "kidneybeans": {
                "name": "Kidney Beans (Rajma)",
                "season": ["winter", "monsoon"],
                "water_requirement": "medium",
                "soil_ph": [5.5, 6.8],
                "temperature": [15, 25],
                "market_demand": "high",
                "sustainability_score": 0.88,
                "profit_margin": 0.40,
                "base_yield": 12,
                "regions": ["jammu and kashmir", "himachal pradesh", "uttarakhand", "maharashtra", "karnataka"]
            },
            "pigeonpeas": {
                "name": "Pigeon Peas (Arhar/Tur Dal)",
                "season": ["monsoon"],
                "water_requirement": "low",
                "soil_ph": [6.5, 7.5],
                "temperature": [20, 35],
                "market_demand": "high",
                "sustainability_score": 0.90,
                "profit_margin": 0.35,
                "base_yield": 9,
                "regions": ["maharashtra", "madhya pradesh", "karnataka", "gujarat", "uttar pradesh", "telangana"]
            },
            "mothbeans": {
                "name": "Moth Beans",
                "season": ["monsoon", "summer"],
                "water_requirement": "very_low",
                "soil_ph": [6.0, 7.8],
                "temperature": [24, 38],
                "market_demand": "medium",
                "sustainability_score": 0.94,
                "profit_margin": 0.32,
                "base_yield": 7,
                "regions": ["rajasthan", "gujarat", "maharashtra", "haryana", "punjab"]
            },
            "mungbean": {
                "name": "Mung Bean (Green Gram)",
                "season": ["summer", "monsoon"],
                "water_requirement": "low",
                "soil_ph": [6.2, 7.2],
                "temperature": [25, 35],
                "market_demand": "high",
                "sustainability_score": 0.92,
                "profit_margin": 0.35,
                "base_yield": 8,
                "regions": ["rajasthan", "maharashtra", "andhra pradesh", "karnataka", "bihar", "gujarat"]
            },
            "blackgram": {
                "name": "Black Gram (Urad Dal)",
                "season": ["monsoon", "summer"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.5],
                "temperature": [25, 35],
                "market_demand": "high",
                "sustainability_score": 0.90,
                "profit_margin": 0.36,
                "base_yield": 8,
                "regions": ["madhya pradesh", "uttar pradesh", "andhra pradesh", "tamil nadu", "maharashtra", "karnataka"]
            },
            "lentil": {
                "name": "Lentil (Masoor Dal)",
                "season": ["winter"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.5],
                "temperature": [15, 25],
                "market_demand": "high",
                "sustainability_score": 0.90,
                "profit_margin": 0.34,
                "base_yield": 9,
                "regions": ["madhya pradesh", "uttar pradesh", "bihar", "west bengal", "rajasthan"]
            },
            "pomegranate": {
                "name": "Pomegranate",
                "season": ["winter", "monsoon"],
                "water_requirement": "low",
                "soil_ph": [6.5, 7.8],
                "temperature": [20, 36],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.50,
                "base_yield": 60,
                "regions": ["maharashtra", "gujarat", "karnataka", "andhra pradesh", "rajasthan"]
            },
            "banana": {
                "name": "Banana",
                "season": ["all"],
                "water_requirement": "high",
                "soil_ph": [6.0, 7.5],
                "temperature": [20, 35],
                "market_demand": "high",
                "sustainability_score": 0.78,
                "profit_margin": 0.42,
                "base_yield": 300,
                "regions": ["tamil nadu", "maharashtra", "gujarat", "andhra pradesh", "karnataka", "kerala", "bihar"]
            },
            "mango": {
                "name": "Mango",
                "season": ["summer", "spring"],
                "water_requirement": "medium",
                "soil_ph": [5.5, 7.5],
                "temperature": [22, 38],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.48,
                "base_yield": 80,
                "regions": ["uttar pradesh", "andhra pradesh", "karnataka", "bihar", "gujarat", "maharashtra", "tamil nadu"]
            },
            "grapes": {
                "name": "Grapes",
                "season": ["spring", "summer"],
                "water_requirement": "medium",
                "soil_ph": [6.5, 7.5],
                "temperature": [15, 35],
                "market_demand": "high",
                "sustainability_score": 0.80,
                "profit_margin": 0.52,
                "base_yield": 120,
                "regions": ["maharashtra", "karnataka", "tamil nadu", "andhra pradesh", "punjab"]
            },
            "watermelon": {
                "name": "Watermelon",
                "season": ["summer"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.2],
                "temperature": [24, 35],
                "market_demand": "high",
                "sustainability_score": 0.76,
                "profit_margin": 0.38,
                "base_yield": 180,
                "regions": ["uttar pradesh", "karnataka", "andhra pradesh", "tamil nadu", "rajasthan", "madhya pradesh"]
            },
            "muskmelon": {
                "name": "Muskmelon",
                "season": ["summer"],
                "water_requirement": "low",
                "soil_ph": [6.0, 7.2],
                "temperature": [24, 35],
                "market_demand": "medium",
                "sustainability_score": 0.78,
                "profit_margin": 0.36,
                "base_yield": 120,
                "regions": ["punjab", "uttar pradesh", "haryana", "rajasthan", "madhya pradesh", "andhra pradesh"]
            },
            "apple": {
                "name": "Apple",
                "season": ["winter", "autumn"],
                "water_requirement": "medium",
                "soil_ph": [5.5, 6.8],
                "temperature": [5, 22],
                "market_demand": "high",
                "sustainability_score": 0.85,
                "profit_margin": 0.55,
                "base_yield": 70,
                "regions": ["jammu and kashmir", "himachal pradesh", "uttarakhand"]
            },
            "orange": {
                "name": "Orange (Citrus)",
                "season": ["winter"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.5],
                "temperature": [15, 32],
                "market_demand": "high",
                "sustainability_score": 0.82,
                "profit_margin": 0.44,
                "base_yield": 90,
                "regions": ["maharashtra", "madhya pradesh", "assam", "rajasthan", "punjab"]
            },
            "papaya": {
                "name": "Papaya",
                "season": ["all"],
                "water_requirement": "medium",
                "soil_ph": [6.0, 7.0],
                "temperature": [22, 35],
                "market_demand": "high",
                "sustainability_score": 0.80,
                "profit_margin": 0.45,
                "base_yield": 250,
                "regions": ["andhra pradesh", "gujarat", "karnataka", "madhya pradesh", "maharashtra", "west bengal"]
            },
            "coconut": {
                "name": "Coconut",
                "season": ["all"],
                "water_requirement": "high",
                "soil_ph": [5.2, 7.5],
                "temperature": [22, 35],
                "market_demand": "high",
                "sustainability_score": 0.95,
                "profit_margin": 0.48,
                "base_yield": 60,
                "regions": ["kerala", "tamil nadu", "karnataka", "andhra pradesh", "odisha", "west bengal", "goa"]
            },
            "jute": {
                "name": "Jute",
                "season": ["monsoon"],
                "water_requirement": "very_high",
                "soil_ph": [6.0, 7.5],
                "temperature": [24, 37],
                "market_demand": "medium",
                "sustainability_score": 0.85,
                "profit_margin": 0.30,
                "base_yield": 15,
                "regions": ["west bengal", "bihar", "assam", "odisha", "meghalaya"]
            }
        }

    # ------------------------------------------------------------------
    # Model Loading
    # ------------------------------------------------------------------

    async def load_model(self):
        """Load the trained 33-crop model"""
        try:
            if os.path.exists(self.model_path):
                model_data = joblib.load(self.model_path)
                self.model = model_data['model']
                self.scaler = model_data['scaler']
                self.label_encoder = model_data['label_encoder']
                logger.info(f"Loaded production 42-crop recommendation model with {len(self.label_encoder.classes_)} classes.")
            else:
                logger.warning(f"Model file not found at {self.model_path}")
            
            self.is_loaded = True
            self.last_updated = datetime.now().isoformat()
            
        except Exception as e:
            logger.error(f"Failed to load crop recommendation model: {str(e)}")
            raise

    # ------------------------------------------------------------------
    # Location Intelligence Helpers
    # ------------------------------------------------------------------

    def _extract_state(self, location: Optional[str]) -> Optional[str]:
        """Extract Indian state or region from location string"""
        if not location:
            return None
        
        loc_lower = location.lower()
        indian_states = [
            "karnataka", "maharashtra", "tamil nadu", "kerala", "andhra pradesh",
            "telangana", "punjab", "haryana", "uttar pradesh", "madhya pradesh",
            "gujarat", "rajasthan", "bihar", "west bengal", "odisha", "assam",
            "himachal pradesh", "jammu and kashmir", "uttarakhand", "goa", "meghalaya"
        ]
        
        for state in indian_states:
            if state in loc_lower:
                return state
        
        # Check district/city aliases
        city_to_state = {
            "anekal": "karnataka", "bengaluru": "karnataka", "bangalore": "karnataka", "mysuru": "karnataka", "mysore": "karnataka", "hassan": "karnataka", "davangere": "karnataka", "kolar": "karnataka",
            "pune": "maharashtra", "mumbai": "maharashtra", "nagpur": "maharashtra", "kolhapur": "maharashtra", "nashik": "maharashtra", "solapur": "maharashtra",
            "ludhiana": "punjab", "amritsar": "punjab", "jalandhar": "punjab",
            "shimla": "himachal pradesh", "kullu": "himachal pradesh", "mandi": "himachal pradesh",
            "kolkata": "west bengal", "bardhaman": "west bengal", "siliguri": "west bengal",
            "coimbatore": "tamil nadu", "madurai": "tamil nadu", "chennai": "tamil nadu",
            "kochi": "kerala", "wayanad": "kerala", "thiruvananthapuram": "kerala",
            "hyderabad": "telangana", "warangal": "telangana",
            "vijayawada": "andhra pradesh", "visakhapatnam": "andhra pradesh", "guntur": "andhra pradesh",
            "ahmedabad": "gujarat", "surat": "gujarat", "rajkot": "gujarat", "junagadh": "gujarat",
            "jaipur": "rajasthan", "jodhpur": "rajasthan", "udaipur": "rajasthan",
            "indore": "madhya pradesh", "bhopal": "madhya pradesh", "jabalpur": "madhya pradesh",
            "lucknow": "uttar pradesh", "kanpur": "uttar pradesh", "varanasi": "uttar pradesh", "agra": "uttar pradesh"
        }
        
        for city, st in city_to_state.items():
            if re.search(r'\b' + re.escape(city) + r'\b', loc_lower):
                return st
                
        return None

    def _calculate_location_score(self, crop_key: str, state: Optional[str]) -> float:
        """Calculate location-based affinity bonus or penalty"""
        if not state:
            return 0.0
            
        crop_info = self.crop_database.get(crop_key, {})
        allowed_regions = crop_info.get("regions", [])
        
        if "all" in allowed_regions:
            return 0.05
            
        if state in allowed_regions:
            return 0.12  # Strong local adaptation bonus
            
        # Severe agro-climatic mismatch penalties
        if crop_key == "apple" and state in ["kerala", "tamil nadu", "andhra pradesh", "karnataka", "goa", "telangana"]:
            return -0.40  # Apple requires temperate chilling hours
            
        if crop_key == "coconut" and state in ["himachal pradesh", "jammu and kashmir", "uttarakhand", "punjab"]:
            return -0.40  # Coconut cannot survive northern sub-zero winters
            
        if crop_key in ["tea", "coffee"] and state in ["rajasthan", "punjab", "haryana"]:
            return -0.30  # Coffee/Tea requires humid acidic hills
            
        return 0.0

    # ------------------------------------------------------------------
    # Prediction Interface
    # ------------------------------------------------------------------

    async def predict(
        self,
        features: Union[np.ndarray, List, Dict[str, Any]],
        season: str = "monsoon",
        market_demand: Optional[str] = None,
        area: float = 1.0,
        irrigation_method: str = "drip",
        location: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Predict crop recommendations based on input features and location
        
        Args:
            features: Array of [N, P, K, pH, temperature, humidity, rainfall] or dict of parameters
            season: Growing season
            market_demand: Market demand level
            area: Farm area in acres
            irrigation_method: Irrigation method
            location: Farm location (city, state, region)
            
        Returns:
            List of crop recommendations with confidence scores and metadata
        """
        if not self.is_loaded:
            raise ValueError("Model not loaded. Call load_model() first.")
        
        try:
            # Handle dictionary inputs gracefully
            if isinstance(features, dict):
                location = features.get("location", location)
                season = features.get("season", season)
                market_demand = features.get("market_demand", market_demand)
                area = float(features.get("area", area))
                irrigation_method = features.get("irrigation_method", irrigation_method)
                ph_val = float(features.get("pH", features.get("ph", 6.5)))
                features = np.array([[
                    float(features.get("N", 50.0)),
                    float(features.get("P", 50.0)),
                    float(features.get("K", 50.0)),
                    ph_val,
                    float(features.get("temperature", 25.0)),
                    float(features.get("humidity", 65.0)),
                    float(features.get("rainfall", 100.0))
                ]])
            elif isinstance(features, (list, tuple)):
                features = np.array(features, dtype=float)
            
            if isinstance(features, np.ndarray) and features.ndim == 1:
                features = features.reshape(1, -1)

            # Scale features
            features_scaled = self.scaler.transform(features)
            
            # Get prediction probabilities from RandomForest
            probabilities = self.model.predict_proba(features_scaled)[0]
            crop_names = self.label_encoder.classes_
            
            # Extract state for location intelligence
            state = self._extract_state(location)
            
            recommendations = []
            
            for i, prob in enumerate(probabilities):
                crop_key = str(crop_names[i]).lower()
                crop_info = self.crop_database.get(crop_key, {})
                
                base_score = float(prob)
                
                # Season match bonus
                crop_seasons = crop_info.get("season", [])
                season_bonus = 0.08 if ("all" in crop_seasons or season.lower() in [s.lower() for s in crop_seasons]) else 0.0
                
                # Market demand bonus
                market_bonus = 0.04 if market_demand == crop_info.get("market_demand") else 0.0
                
                # Location agro-climatic affinity bonus/penalty
                loc_bonus = self._calculate_location_score(crop_key, state)
                
                final_score = base_score + season_bonus + market_bonus + loc_bonus
                final_score = max(0.01, min(final_score, 0.99))
                
                # Calculate expected yield and profit
                base_yield = self._calculate_expected_yield(crop_key, features[0], area)
                expected_profit = base_yield * crop_info.get("profit_margin", 0.3) * 1000
                
                # Generate localized reasons
                reasons = self._generate_reasons(crop_key, features[0], season, state, loc_bonus)
                
                recommendations.append({
                    "crop": crop_info.get("name", crop_key.title()),
                    "crop_key": crop_key,
                    "confidence": float(final_score),
                    "suitability_score": float(base_score),
                    "expected_yield": base_yield,
                    "expected_profit": float(expected_profit),
                    "sustainability_score": crop_info.get("sustainability_score", 0.75),
                    "water_requirement": crop_info.get("water_requirement", "medium"),
                    "season_match": ("all" in crop_seasons or season.lower() in [s.lower() for s in crop_seasons]),
                    "market_demand": crop_info.get("market_demand", "high"),
                    "reasons": reasons,
                    "pros": self._generate_pros(crop_key, crop_info),
                    "cons": self._generate_cons(crop_key, crop_info, features[0])
                })
            
            # Sort by confidence score descending
            recommendations.sort(key=lambda x: x["confidence"], reverse=True)
            
            # Return top 5 recommendations
            return recommendations[:5]
            
        except Exception as e:
            logger.error(f"Error in crop prediction: {str(e)}")
            raise

    # ------------------------------------------------------------------
    # Yield & Reason Generation
    # ------------------------------------------------------------------

    def _calculate_expected_yield(self, crop_key: str, features: np.ndarray, area: float) -> float:
        """Calculate expected yield based on crop and conditions"""
        crop_info = self.crop_database.get(crop_key, {})
        base_yield = crop_info.get("base_yield", 20.0)
        
        ph = features[3]
        temp = features[4]
        
        # pH penalty
        ph_range = crop_info.get("soil_ph", [5.5, 7.5])
        ph_factor = 1.0 if (ph_range[0] <= ph <= ph_range[1]) else 0.85
        
        # Temp penalty
        temp_range = crop_info.get("temperature", [18, 32])
        temp_factor = 1.0 if (temp_range[0] <= temp <= temp_range[1]) else 0.85
        
        return round(float(base_yield * area * ph_factor * temp_factor), 1)

    def _generate_reasons(
        self,
        crop_key: str,
        features: np.ndarray,
        season: str,
        state: Optional[str],
        loc_bonus: float
    ) -> List[str]:
        """Generate accurate localized agronomic reasons"""
        reasons = []
        crop_info = self.crop_database.get(crop_key, {})
        name = crop_info.get("name", crop_key.title())
        
        # Location specific reason
        if state and loc_bonus > 0:
            reasons.append(f"Highly recommended cultivar for {state.title()} agro-climatic conditions")
        
        # Season
        crop_seasons = crop_info.get("season", [])
        if "all" in crop_seasons or season.lower() in [s.lower() for s in crop_seasons]:
            reasons.append(f"Favorable {season.title()} growing season")
            
        # Soil pH
        ph_range = crop_info.get("soil_ph", [5.5, 7.5])
        if ph_range[0] <= features[3] <= ph_range[1]:
            reasons.append(f"Soil pH of {features[3]:.1f} is optimal (target: {ph_range[0]}-{ph_range[1]})")
            
        # Temperature
        temp_range = crop_info.get("temperature", [18, 32])
        if temp_range[0] <= features[4] <= temp_range[1]:
            reasons.append(f"Temperature of {features[4]:.1f}°C matches ideal crop physiological thermal range")
            
        # Market
        if crop_info.get("market_demand") == "high":
            reasons.append("High commercial demand in agricultural markets")
            
        if not reasons:
            reasons = ["Good overall soil nutrient balance for this cultivar", "Favorable microclimate suitability"]
            
        return reasons

    def _generate_pros(self, crop_key: str, crop_info: Dict) -> List[str]:
        """Generate pros for the crop"""
        pros = []
        if crop_info.get("profit_margin", 0) >= 0.38:
            pros.append("High commercial profit margin")
        if crop_info.get("sustainability_score", 0) >= 0.85:
            pros.append("Excellent soil health & sustainability score")
        if crop_info.get("water_requirement") in ["low", "very_low"]:
            pros.append("Drought resilient (low water requirement)")
        if crop_info.get("market_demand") == "high":
            pros.append("Strong APMC market liquidity")
        if not pros:
            pros.append("Reliable regional yield potential")
        return pros

    def _generate_cons(self, crop_key: str, crop_info: Dict, features: np.ndarray) -> List[str]:
        """Generate cons for the crop"""
        cons = []
        if crop_info.get("water_requirement") == "very_high":
            cons.append("Requires extensive irrigation infrastructure")
        if crop_info.get("sustainability_score", 1.0) < 0.70:
            cons.append("Intensive nutrient consumer")
        ph_range = crop_info.get("soil_ph", [5.5, 7.5])
        if not (ph_range[0] <= features[3] <= ph_range[1]):
            cons.append(f"Soil pH {features[3]:.1f} is outside ideal range ({ph_range[0]}-{ph_range[1]})")
        return cons
