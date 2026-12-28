"""
Image processing and quality-assessment utilities for disease detection.
"""

import numpy as np
from PIL import Image
import io
import logging
from typing import Any, Dict, List

logger = logging.getLogger(__name__)


def compute_image_quality(image: Image.Image) -> Dict[str, Any]:
    """Assess leaf image quality using pure Pillow + NumPy heuristics.

    Checks:
      - Resolution (min side >= 200px)
      - Brightness (mean luminance 0..255; catches very dark or blown-out frames)
      - Contrast (std dev of luminance; catches blank/covered lens frames)
      - Sharpness (variance of discrete 2D Laplacian; catches motion/focus blur)
      - Foliage cue (gentle warning only if very little green/yellow-brown plant hue)
    """
    rgb = image.convert("RGB")
    width, height = rgb.size

    # Evaluate sharpness/brightness on a consistent working size so thresholds stay stable
    work = rgb.copy()
    work.thumbnail((256, 256))
    arr = np.asarray(work, dtype=np.float32)

    gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))

    # Discrete 2D Laplacian variance (pure NumPy, zero OpenCV dependency)
    if gray.shape[0] >= 3 and gray.shape[1] >= 3:
        lap = (
            -4.0 * gray[1:-1, 1:-1]
            + gray[:-2, 1:-1]
            + gray[2:, 1:-1]
            + gray[1:-1, :-2]
            + gray[1:-1, 2:]
        )
        sharpness = float(np.var(lap))
    else:
        sharpness = 0.0

    # Loose plant-hue ratio (green or yellow/brown lesion hues) — gentle advisory only
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    greenish = (g > r * 0.90) & (g > b * 1.05) & (g > 35)
    yellow_brown = (r > 60) & (g > 45) & (r > b * 1.15) & (g > b * 1.05)
    foliage_ratio = float(np.mean(greenish | yellow_brown))

    warnings: List[str] = []
    retake_guidance: List[str] = []
    blocking_issue = False

    if min(width, height) < 200:
        warnings.append("low_resolution")
        retake_guidance.append("Move closer or use a higher-resolution photo (at least 200×200 px).")
        blocking_issue = True

    if contrast < 14.0:
        warnings.append("low_contrast")
        retake_guidance.append("The photo looks blank, washed out, or obstructed. Retake with the leaf filling the frame.")
        blocking_issue = True

    if brightness < 58.0:
        warnings.append("too_dark")
        retake_guidance.append("Photo is too dark. Move into bright, even daylight and retake.")
        blocking_issue = True
    elif brightness > 225.0:
        warnings.append("overexposed")
        retake_guidance.append("Photo is overexposed. Avoid direct harsh glare or flash.")

    if sharpness < 120.0:
        warnings.append("blurry")
        retake_guidance.append("Photo appears blurry. Hold the camera steady and tap the leaf to focus before capturing.")
        blocking_issue = True

    if foliage_ratio < 0.08:
        warnings.append("low_foliage_signal")
        retake_guidance.append("Very little leaf texture detected. Center one affected plant leaf against a plain background.")

    return {
        "ok": not blocking_issue,
        "warnings": warnings,
        "retake_guidance": retake_guidance,
        "metrics": {
            "width": width,
            "height": height,
            "brightness": round(brightness, 2),
            "contrast": round(contrast, 2),
            "sharpness": round(sharpness, 2),
            "foliage_ratio": round(foliage_ratio, 3),
        },
    }


class ImageProcessor:
    """Handles image preprocessing and quality checks for ML models."""

    def __init__(self, target_size=(224, 224)):
        self.target_size = target_size
        logger.info(f"ImageProcessor initialized with target size: {target_size}")

    async def assess_image_quality(self, image_data: bytes) -> Dict[str, Any]:
        """Return structured image-quality metrics & retake guidance."""
        image = Image.open(io.BytesIO(image_data))
        return compute_image_quality(image)

    async def process_image(self, image_data: bytes) -> np.ndarray:
        """Process image data for model input."""
        try:
            image = Image.open(io.BytesIO(image_data))
            if image.mode != "RGB":
                image = image.convert("RGB")
            image = image.resize(self.target_size)
            img_array = np.array(image) / 255.0
            img_array = np.expand_dims(img_array, axis=0)
            return img_array
        except Exception as e:
            logger.error(f"Error processing image: {str(e)}")
            raise

    def validate_image(self, image_data: bytes) -> bool:
        """Validate if the data is a valid image."""
        try:
            Image.open(io.BytesIO(image_data))
            return True
        except Exception:
            return False
