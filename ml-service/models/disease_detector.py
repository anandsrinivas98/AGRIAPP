"""
Disease Detector Model
Detects crop diseases from images using a pre-trained Hugging Face PlantVillage vision model
(MobileNetV2 / EfficientNet) with local PyTorch weights fallback.
"""

import json
import logging
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import torch
import torch.nn as nn
import torchvision.models as tv_models
import torchvision.transforms as transforms

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Paths, constants, and default Hugging Face model
# ---------------------------------------------------------------------------

MODEL_PATH = Path(__file__).parent / "disease_model.pth"
CLASSES_PATH = Path(__file__).parent / "disease_classes.json"
HF_DEFAULT_MODEL = "linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification"

SEVERITY_THRESHOLDS = {"High": 0.80, "Moderate": 0.50}

# ---------------------------------------------------------------------------
# Pure helper function
# ---------------------------------------------------------------------------


def severity_from_confidence(conf: float) -> str:
    """Return severity label for a given softmax confidence score.

    Args:
        conf: Confidence value in [0.0, 1.0].

    Returns:
        "High" if conf >= 0.80, "Moderate" if conf >= 0.50, else "Low".
    """
    if conf >= SEVERITY_THRESHOLDS["High"]:
        return "High"
    if conf >= SEVERITY_THRESHOLDS["Moderate"]:
        return "Moderate"
    return "Low"


# ---------------------------------------------------------------------------
# Treatment / prevention lookup for all 38 PlantVillage classes
# ---------------------------------------------------------------------------

TREATMENT_LOOKUP: Dict[str, Dict[str, str]] = {
    "Apple___Apple_scab": {
        "treatment": "Apply myclobutanil or captan fungicide at 7–10 day intervals during wet weather.",
        "prevention": "Choose scab-resistant varieties; rake and destroy fallen leaves in autumn.",
    },
    "Apple___Black_rot": {
        "treatment": "Prune infected wood to healthy tissue; apply copper-based fungicide.",
        "prevention": "Remove mummified fruits; maintain good canopy airflow.",
    },
    "Apple___Cedar_apple_rust": {
        "treatment": "Apply myclobutanil at pink bud stage and repeat every 7–10 days.",
        "prevention": "Remove nearby juniper/cedar hosts; plant resistant apple varieties.",
    },
    "Apple___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Continue regular monitoring and balanced fertilisation.",
    },
    "Blueberry___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Maintain soil pH 4.5–5.5 and adequate drainage.",
    },
    "Cherry_(including_sour)___Powdery_mildew": {
        "treatment": "Apply sulphur or potassium bicarbonate fungicide; remove infected shoots.",
        "prevention": "Ensure adequate spacing and air circulation; avoid high nitrogen.",
    },
    "Cherry_(including_sour)___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Prune for open canopy; monitor for pests regularly.",
    },
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": {
        "treatment": "Apply strobilurin or triazole fungicide at early symptom onset.",
        "prevention": "Rotate with non-host crops; use resistant hybrids; manage debris.",
    },
    "Corn_(maize)___Common_rust_": {
        "treatment": "Apply triazole fungicide if rust pustules appear before tasselling.",
        "prevention": "Plant resistant hybrids; scout fields weekly during warm humid weather.",
    },
    "Corn_(maize)___Northern_Leaf_Blight": {
        "treatment": "Apply propiconazole or pyraclostrobin at early tassel stage if needed.",
        "prevention": "Use resistant hybrids; till crop debris; rotate crops.",
    },
    "Corn_(maize)___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Maintain balanced fertility and adequate plant spacing.",
    },
    "Grape___Black_rot": {
        "treatment": "Apply mancozeb or myclobutanil every 10–14 days from bud break.",
        "prevention": "Remove mummified berries and infected canes; improve air circulation.",
    },
    "Grape___Esca_(Black_Measles)": {
        "treatment": "No curative chemical available; remove and destroy infected wood.",
        "prevention": "Protect pruning wounds with Trichoderma paste; avoid large pruning cuts.",
    },
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": {
        "treatment": "Apply copper-based fungicide or mancozeb at symptom onset.",
        "prevention": "Improve canopy airflow; avoid overhead irrigation.",
    },
    "Grape___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Regular canopy management and balanced fertilisation.",
    },
    "Orange___Haunglongbing_(Citrus_greening)": {
        "treatment": "No cure; remove and destroy infected trees to prevent spread.",
        "prevention": "Control Asian citrus psyllid with insecticides; use certified disease-free nursery stock.",
    },
    "Peach___Bacterial_spot": {
        "treatment": "Apply copper hydroxide sprays during dormant and growing seasons.",
        "prevention": "Plant resistant varieties; avoid wetting foliage; remove infected tissue.",
    },
    "Peach___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Thin fruit to reduce disease pressure; monitor regularly.",
    },
    "Pepper,_bell___Bacterial_spot": {
        "treatment": "Apply copper bactericide plus mancozeb; remove heavily infected plants.",
        "prevention": "Use certified seed; avoid overhead irrigation; rotate crops.",
    },
    "Pepper,_bell___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Maintain good airflow and avoid overwatering.",
    },
    "Potato___Early_blight": {
        "treatment": "Apply chlorothalonil or mancozeb at first sign of symptoms.",
        "prevention": "Use certified seed; destroy crop debris; apply balanced potassium fertiliser.",
    },
    "Potato___Late_blight": {
        "treatment": "Apply metalaxyl-M + mancozeb immediately; repeat every 5–7 days in wet weather.",
        "prevention": "Plant resistant varieties; destroy volunteer plants; avoid overhead irrigation.",
    },
    "Potato___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Use certified seed potatoes and practice crop rotation.",
    },
    "Raspberry___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Prune old canes annually; maintain good drainage.",
    },
    "Soybean___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Rotate with non-legume crops; scout for soybean cyst nematode.",
    },
    "Squash___Powdery_mildew": {
        "treatment": "Apply potassium bicarbonate or sulphur fungicide at first sign.",
        "prevention": "Space plants for air circulation; avoid excess nitrogen fertilisation.",
    },
    "Strawberry___Leaf_scorch": {
        "treatment": "Apply copper fungicide; remove and destroy severely infected leaves.",
        "prevention": "Use disease-free transplants; avoid overhead watering; rotate planting sites.",
    },
    "Strawberry___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Renovate beds after harvest; remove old mulch annually.",
    },
    "Tomato___Bacterial_spot": {
        "treatment": "Apply copper hydroxide + mancozeb sprays every 5–7 days.",
        "prevention": "Use disease-free seed; avoid working in wet foliage; rotate crops.",
    },
    "Tomato___Early_blight": {
        "treatment": "Apply chlorothalonil or azoxystrobin; remove lower infected leaves.",
        "prevention": "Mulch around base; maintain consistent soil moisture; rotate crops.",
    },
    "Tomato___Late_blight": {
        "treatment": "Apply metalaxyl-M + mancozeb immediately; remove infected plant material.",
        "prevention": "Avoid overhead irrigation; destroy volunteer tomatoes; plant resistant varieties.",
    },
    "Tomato___Leaf_Mold": {
        "treatment": "Apply chlorothalonil or copper-based fungicide; improve ventilation.",
        "prevention": "Reduce greenhouse humidity below 85%; space plants adequately.",
    },
    "Tomato___Septoria_leaf_spot": {
        "treatment": "Apply mancozeb or chlorothalonil at first sign; remove infected leaves.",
        "prevention": "Stake plants to reduce splash dispersal; use drip irrigation; rotate annually.",
    },
    "Tomato___Spider_mites Two-spotted_spider_mite": {
        "treatment": "Apply abamectin or insecticidal soap; ensure adequate irrigation.",
        "prevention": "Introduce predatory mites; avoid drought stress; reduce dusty conditions.",
    },
    "Tomato___Target_Spot": {
        "treatment": "Apply azoxystrobin or propiconazole fungicide at early disease onset.",
        "prevention": "Improve air circulation; avoid leaf wetness; remove crop debris.",
    },
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": {
        "treatment": "No curative treatment; remove and destroy infected plants promptly.",
        "prevention": "Control whitefly populations; use reflective mulches; plant resistant varieties.",
    },
    "Tomato___Tomato_mosaic_virus": {
        "treatment": "No cure; remove infected plants; disinfect tools with 10% bleach.",
        "prevention": "Use virus-free seed; wash hands before handling plants; control aphids.",
    },
    "Tomato___healthy": {
        "treatment": "No treatment required.",
        "prevention": "Maintain balanced fertilisation and regular monitoring.",
    },
}


# ---------------------------------------------------------------------------
# Detector class
# ---------------------------------------------------------------------------


class DiseaseDetector:
    """Detects crop diseases from images using Hugging Face PlantVillage model or local weights."""

    MODEL_PATH = MODEL_PATH
    CLASSES_PATH = CLASSES_PATH
    INPUT_SIZE = (224, 224)
    SEVERITY_THRESHOLDS = SEVERITY_THRESHOLDS

    def __init__(self) -> None:
        self.model: Optional[Any] = None
        self.use_hf: bool = False
        self.disease_classes: List[str] = []
        self.is_loaded: bool = False
        self.model_path: Optional[str] = None
        self.last_updated: Optional[str] = None
        logger.info("DiseaseDetector initialised")

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _build_model(self) -> nn.Module:
        """Build EfficientNet-B0 with a 38-class classification head."""
        model = tv_models.efficientnet_b0(weights=None)
        model.classifier[1] = nn.Linear(1280, 38)
        return model

    # ------------------------------------------------------------------
    # Public interface
    # ------------------------------------------------------------------

    async def load_model(self) -> None:
        """Load pre-trained Hugging Face model or local PyTorch state-dict."""
        # Always load standard 38 disease class labels
        with open(self.CLASSES_PATH, "r", encoding="utf-8") as f:
            self.disease_classes = json.load(f)

        # 1. Attempt loading Hugging Face pre-trained model
        hf_model_name = os.getenv("HF_DISEASE_MODEL", HF_DEFAULT_MODEL)
        disable_hf = os.getenv("DISABLE_HF_MODELS", "false").lower() == "true"

        if not disable_hf and hf_model_name:
            try:
                from transformers import AutoModelForImageClassification
                logger.info("Connecting to Hugging Face pre-trained model: %s", hf_model_name)
                hf_model = AutoModelForImageClassification.from_pretrained(hf_model_name)
                hf_model.eval()
                self.model = hf_model
                self.use_hf = True
                self.is_loaded = True
                self.model_path = f"huggingface:{hf_model_name}"
                self.last_updated = datetime.now().isoformat()
                logger.info("Successfully loaded Hugging Face model: %s", hf_model_name)
                return
            except Exception as e:
                logger.warning(
                    "Could not load Hugging Face model (%s): %s. Falling back to local model.",
                    hf_model_name, e
                )

        # 2. Fallback to local PyTorch state dict
        if not self.MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Disease model file not found at '{self.MODEL_PATH}'. "
                "Run ml-service/training/train_disease_model.py to generate it."
            )

        model = self._build_model()
        state_dict = torch.load(self.MODEL_PATH, map_location="cpu")
        model.load_state_dict(state_dict)
        model.eval()
        self.model = model
        self.use_hf = False
        self.is_loaded = True
        self.model_path = str(self.MODEL_PATH)
        self.last_updated = datetime.now().isoformat()
        logger.info("DiseaseDetector local model loaded from %s", self.MODEL_PATH)

    async def predict(
        self, image: np.ndarray, crop_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """Detect disease from a preprocessed crop image.

        Args:
            image: Numpy array of shape (1, 224, 224, 3) with values in [0, 1],
                   as produced by ImageProcessor.process_image().
            crop_type: Optional crop type hint.

        Returns:
            dict matching DiseaseDetectionResponse shape.
        """
        # Tensor conversion: (1, H, W, C) float64 → (1, C, H, W) float32
        tensor = torch.from_numpy(image).permute(0, 3, 1, 2).float()

        # ImageNet normalisation
        normalize = transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225],
        )
        tensor = normalize(tensor.squeeze(0)).unsqueeze(0)

        # Forward pass
        with torch.no_grad():
            if self.use_hf:
                outputs = self.model(pixel_values=tensor)
                logits = outputs.logits if hasattr(outputs, "logits") else outputs
            else:
                logits = self.model(tensor)

        probabilities = torch.softmax(logits, dim=1).squeeze(0)

        # Top-5 predictions
        top5_probs, top5_indices = torch.topk(probabilities, k=min(5, len(self.disease_classes)))

        all_predictions: List[Dict[str, Any]] = []
        for prob, idx in zip(top5_probs.tolist(), top5_indices.tolist()):
            label = self.disease_classes[idx]
            lookup = TREATMENT_LOOKUP.get(label, {"treatment": "", "prevention": ""})
            pred_severity = "None" if "healthy" in label.lower() else severity_from_confidence(float(prob))
            all_predictions.append(
                {
                    "disease": label,
                    "confidence": round(float(prob), 6),
                    "severity": pred_severity,
                    "treatment": lookup["treatment"],
                    "prevention": lookup["prevention"],
                }
            )

        # Top prediction
        top = all_predictions[0]
        detected_disease: str = top["disease"]
        confidence: float = top["confidence"]
        severity: str = top["severity"]

        top_lookup = TREATMENT_LOOKUP.get(
            detected_disease, {"treatment": "", "prevention": ""}
        )

        return {
            "detected_disease": detected_disease,
            "confidence": confidence,
            "severity": severity,
            "all_predictions": all_predictions,
            "recommendations": {
                "treatment": top_lookup["treatment"],
                "prevention": top_lookup["prevention"],
            },
            "timestamp": datetime.now().isoformat(),
        }
