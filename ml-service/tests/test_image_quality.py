import numpy as np
from PIL import Image, ImageFilter

from utils.image_processor import compute_image_quality


def _make_textured_leaf_image(size=(320, 320), brightness=140):
    rng = np.random.default_rng(42)
    arr = np.zeros((size[1], size[0], 3), dtype=np.uint8)
    # Crisp green leaf-like checkerboard/vein texture
    yy, xx = np.mgrid[0:size[1], 0:size[0]]
    pattern = ((xx // 6 + yy // 6) % 2) * 55
    arr[:, :, 0] = np.clip(45 + pattern + rng.integers(-8, 8, size=yy.shape), 0, 255)
    arr[:, :, 1] = np.clip(brightness + pattern + rng.integers(-8, 8, size=yy.shape), 0, 255)
    arr[:, :, 2] = np.clip(40 + (pattern // 2), 0, 255)
    return Image.fromarray(arr)


def test_crisp_textured_image_passes_quality():
    res = compute_image_quality(_make_textured_leaf_image())
    assert res["ok"] is True
    assert res["warnings"] == []
    assert res["metrics"]["sharpness"] >= 120.0


def test_blurry_image_flagged_with_retake_guidance():
    blurred = _make_textured_leaf_image().filter(ImageFilter.GaussianBlur(radius=6.0))
    res = compute_image_quality(blurred)
    assert res["ok"] is False
    assert "blurry" in res["warnings"]
    assert len(res["retake_guidance"]) > 0


def test_dark_image_flagged():
    dark = Image.fromarray(np.full((320, 320, 3), 18, dtype=np.uint8))
    res = compute_image_quality(dark)
    assert res["ok"] is False
    assert "too_dark" in res["warnings"]


def test_low_resolution_image_flagged():
    tiny = _make_textured_leaf_image(size=(120, 120))
    res = compute_image_quality(tiny)
    assert res["ok"] is False
    assert "low_resolution" in res["warnings"]


def test_blank_flat_image_flagged():
    blank = Image.fromarray(np.full((320, 320, 3), 180, dtype=np.uint8))
    res = compute_image_quality(blank)
    assert res["ok"] is False
    assert "low_contrast" in res["warnings"]
