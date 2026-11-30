"""
Yield Predictor Model
Loads and runs a trained GradientBoostingRegressor pipeline from a joblib artefact.
"""

import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from datetime import datetime
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)


class YieldPredictor:
    """Predicts crop yield using a trained GBR pipeline loaded from yield_model.pkl"""

    MODEL_PATH = Path(__file__).parent / "yield_model.pkl"

    def __init__(self):
        """Initialize the yield predictor"""
        self.artefact = None
        self.is_loaded = False
        self.model_path = str(self.MODEL_PATH)
        self.last_updated = None
        logger.info("YieldPredictor initialized")

    async def load_model(self) -> None:
        """
        Load the sklearn Pipeline from MODEL_PATH via joblib.

        Raises:
            FileNotFoundError: if the model file does not exist at MODEL_PATH.
        """
        if not self.MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Yield model file not found at '{self.MODEL_PATH}'. "
                "Run ml-service/training/train_yield_model.py to generate it."
            )

        self.artefact = joblib.load(self.MODEL_PATH)
        self.is_loaded = True
        self.model_path = str(self.MODEL_PATH)
        self.last_updated = self.artefact.get("trained_at", datetime.now().isoformat())
        logger.info(f"YieldPredictor model loaded from {self.MODEL_PATH}")

    async def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict crop yield using the loaded GBR pipeline.

        Feature vector order (must match training):
          [crop_enc, country_enc, Year, average_rain_fall_mm_per_year,
           pesticides_tonnes, avg_temp]

        Args:
            features: dict with keys:
                - crop (str): crop name
                - year (int, optional): prediction year (default: current year)
                - rainfall (float, optional): average rainfall mm/year (default: 100)
                - pesticide_usage (float, optional): pesticides in tonnes (default: 0)
                - temperature (float, optional): average temperature °C (default: 25)

        Returns:
            dict with keys:
                - predicted_yield (float): yield in t/ha
                - unit (str): "tons/hectare"
                - confidence (float): calibrated confidence in [0.05, 0.95]
                - confidence_interval (list[float]): [lower, upper] in t/ha
                - factors (dict): feature importances + optional flag
        """
        if not self.is_loaded or self.artefact is None:
            raise RuntimeError("Model is not loaded. Call load_model() first.")

        # Extract features with defaults
        crop = features.get("crop", "rice")
        year = features.get("year", datetime.now().year)
        rainfall = float(features.get("rainfall", 100))
        pesticide_usage = float(features.get("pesticide_usage", 0))
        temperature = float(features.get("temperature", 25))

        # Encode crop using the bundled OrdinalEncoder
        # country_enc is 0 (unknown / global model) since no country is supplied
        crop_encoder = self.artefact["crop_encoder"]
        try:
            # Use DataFrame to avoid sklearn feature-name warnings
            crop_enc_value = crop_encoder.transform(
                pd.DataFrame([[crop, ""]], columns=["Item", "Area"])
            )[0][0]
        except Exception:
            crop_enc_value = -1.0

        crop_enc = float(crop_enc_value)
        country_enc = 0.0

        # Build feature vector matching training feature order:
        # ["crop_enc", "country_enc", "Year",
        #  "average_rain_fall_mm_per_year", "pesticides_tonnes", "avg_temp"]
        X = np.array([[crop_enc, country_enc, year, rainfall, pesticide_usage, temperature]])

        # Point estimate (hg/ha → t/ha)
        pipeline = self.artefact["pipeline"]
        predicted_hgha = float(pipeline.predict(X)[0])
        predicted_yield = predicted_hgha / 10000.0

        # Quantile bounds (hg/ha → t/ha)
        gbr_lower = self.artefact["gbr_lower"]
        gbr_upper = self.artefact["gbr_upper"]
        lower_hgha = float(gbr_lower.predict(X)[0])
        upper_hgha = float(gbr_upper.predict(X)[0])
        lower = lower_hgha / 10000.0
        upper = upper_hgha / 10000.0

        # Ensure interval is well-ordered after unit conversion
        if lower > upper:
            lower, upper = upper, lower
        # Ensure point estimate is inside the interval
        lower = min(lower, predicted_yield)
        upper = max(upper, predicted_yield)

        confidence_interval = [round(lower, 6), round(upper, 6)]

        # Calibrated confidence from interval width vs prediction magnitude
        interval_width = upper - lower
        raw_confidence = 1.0 - float(
            np.clip(interval_width / (2.0 * predicted_yield + 1e-9), 0.0, 1.0)
        )
        confidence = float(np.clip(raw_confidence, 0.05, 0.95))

        # Feature importances from the GBR step
        gbr_step = pipeline.named_steps["gbr"]
        importances = gbr_step.feature_importances_
        feature_names = self.artefact["feature_names"]
        factors: Dict[str, Any] = {
            name: float(imp)
            for name, imp in zip(feature_names, importances)
        }

        # Flag unknown crops
        if crop_enc == -1.0:
            factors["crop_not_in_training_data"] = True

        return {
            "predicted_yield": round(predicted_yield, 6),
            "unit": "tons/hectare",
            "confidence": round(confidence, 6),
            "confidence_interval": confidence_interval,
            "factors": factors,
        }
