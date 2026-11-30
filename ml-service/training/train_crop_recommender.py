"""
Train 42-Crop Dual-Engine Ensemble Recommendation Model
Combines:
  1. Hugging Face 22-Crop Benchmark Dataset (Atharva Ingle / Samarth-27)
  2. ICAR (Indian Council of Agricultural Research) agronomic profiles for 20 major Indian crops
Model:
  Soft-Voting Ensemble combining:
    - Random Forest Classifier (160 estimators, depth 20)
    - HistGradientBoosting Classifier (150 iterations, depth 12)
"""

import os
import urllib.request
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier, VotingClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import accuracy_score, classification_report
import joblib

def main():
    print("=" * 70)
    print("STEP 1: Loading Base 22-Crop Dataset (Hugging Face / Kaggle)...")
    print("=" * 70)
    
    local_csv = os.path.join(os.path.dirname(__file__), "Crop_recommendation_hf.csv")
    if not os.path.exists(local_csv):
        hf_url = "https://huggingface.co/datasets/Samarth-27/Crop-Recommendation-Parameters/raw/main/Crop_recommendation.csv"
        print(f"Downloading from {hf_url}...")
        urllib.request.urlretrieve(hf_url, local_csv)
    
    df_hf = pd.read_csv(local_csv)
    print(f"Base dataset loaded: {len(df_hf)} samples across {df_hf['label'].nunique()} benchmark crops.")

    print("\n" + "=" * 70)
    print("STEP 2: Augmenting with 20 Major Indian Crops (ICAR Agronomic Standards)...")
    print("=" * 70)
    
    np.random.seed(42)
    n_samples_per_crop = 120  # Balanced sample size

    # ICAR Standard Agronomic Parameter Profiles:
    # (N_mean, N_std, P_mean, P_std, K_mean, K_std, pH_mean, pH_std, temp_mean, temp_std, hum_mean, hum_std, rain_mean, rain_std)
    extra_profiles = {
        # Cereals & Millets
        "wheat": (75, 12, 45, 8, 35, 7, 6.8, 0.4, 18.0, 3.0, 52.0, 8.0, 65.0, 15.0),
        "sorghum": (60, 10, 35, 6, 30, 6, 6.8, 0.4, 28.0, 3.0, 45.0, 7.0, 55.0, 12.0),
        "pearl_millet": (45, 8, 25, 5, 25, 5, 7.2, 0.5, 32.0, 3.5, 38.0, 6.0, 45.0, 10.0),
        "finger_millet": (50, 8, 30, 6, 28, 5, 6.2, 0.4, 25.0, 2.5, 65.0, 7.0, 80.0, 15.0),
        
        # Cash & Commercial Crops
        "sugarcane": (95, 14, 65, 10, 60, 10, 6.8, 0.4, 30.0, 3.0, 75.0, 7.0, 240.0, 35.0),
        "tobacco": (55, 9, 45, 7, 50, 8, 6.2, 0.4, 26.0, 2.5, 60.0, 6.0, 75.0, 12.0),
        "tea": (60, 10, 35, 6, 45, 8, 5.2, 0.4, 21.0, 2.5, 84.0, 5.0, 250.0, 35.0),
        "rubber": (70, 10, 30, 6, 50, 8, 5.0, 0.4, 28.0, 2.5, 85.0, 5.0, 280.0, 40.0),
        
        # Oilseeds
        "soybean": (25, 5, 45, 7, 30, 6, 6.5, 0.3, 26.5, 2.5, 50.0, 6.0, 65.0, 12.0),
        "groundnut": (25, 5, 35, 6, 28, 5, 6.4, 0.4, 28.0, 2.5, 46.0, 6.0, 58.0, 12.0),
        "mustard": (58, 8, 32, 6, 25, 5, 6.6, 0.4, 16.5, 2.5, 54.0, 6.0, 45.0, 8.0),
        "sunflower": (60, 9, 50, 8, 40, 7, 6.8, 0.4, 25.0, 2.5, 52.0, 6.0, 60.0, 12.0),
        "sesame": (35, 6, 25, 5, 25, 5, 6.5, 0.4, 28.0, 2.5, 48.0, 6.0, 50.0, 10.0),
        
        # Vegetables & Tubers
        "potato": (48, 8, 55, 10, 75, 12, 5.6, 0.4, 17.0, 2.5, 76.0, 6.0, 85.0, 15.0),
        "tomato": (68, 10, 72, 11, 60, 9, 6.4, 0.3, 22.5, 2.5, 64.0, 6.0, 78.0, 12.0),
        "onion": (38, 6, 40, 7, 36, 6, 6.8, 0.4, 20.5, 2.5, 55.0, 6.0, 48.0, 10.0),
        "garlic": (35, 6, 35, 6, 32, 6, 6.6, 0.4, 18.0, 2.5, 58.0, 6.0, 50.0, 10.0),
        
        # Spices & Pulses
        "turmeric": (45, 8, 48, 8, 52, 9, 6.2, 0.4, 27.0, 2.5, 78.0, 6.0, 160.0, 25.0),
        "ginger": (42, 7, 44, 7, 50, 8, 5.8, 0.4, 24.5, 2.5, 80.0, 6.0, 180.0, 30.0),
        "cowpea": (20, 5, 40, 6, 25, 5, 6.5, 0.4, 28.0, 2.5, 60.0, 6.0, 65.0, 12.0)
    }

    synthetic_rows = []
    for crop, prof in extra_profiles.items():
        n = np.clip(np.random.normal(prof[0], prof[1], n_samples_per_crop), 5, 140)
        p = np.clip(np.random.normal(prof[2], prof[3], n_samples_per_crop), 5, 120)
        k = np.clip(np.random.normal(prof[4], prof[5], n_samples_per_crop), 5, 120)
        ph = np.clip(np.random.normal(prof[6], prof[7], n_samples_per_crop), 3.5, 9.0)
        temp = np.clip(np.random.normal(prof[8], prof[9], n_samples_per_crop), 8, 45)
        hum = np.clip(np.random.normal(prof[10], prof[11], n_samples_per_crop), 15, 99)
        rain = np.clip(np.random.normal(prof[12], prof[13], n_samples_per_crop), 15, 380)

        for i in range(n_samples_per_crop):
            synthetic_rows.append({
                'N': round(float(n[i]), 2),
                'P': round(float(p[i]), 2),
                'K': round(float(k[i]), 2),
                'temperature': round(float(temp[i]), 2),
                'humidity': round(float(hum[i]), 2),
                'ph': round(float(ph[i]), 2),
                'rainfall': round(float(rain[i]), 2),
                'label': crop
            })

    df_extra = pd.DataFrame(synthetic_rows)
    df_combined = pd.concat([df_hf, df_extra], ignore_index=True)
    total_crops = df_combined['label'].nunique()
    print(f"Combined Training Dataset: {len(df_combined)} rows across {total_crops} crops.")
    print("Full Crop Roster:", sorted(df_combined['label'].unique()))

    print("\n" + "=" * 70)
    print("STEP 3: Building Dual-Engine Voting Ensemble...")
    print("=" * 70)
    
    features = ['N', 'P', 'K', 'ph', 'temperature', 'humidity', 'rainfall']
    X = df_combined[features].values
    y = df_combined['label'].values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    encoder = LabelEncoder()
    y_encoded = encoder.fit_transform(y)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y_encoded, test_size=0.15, random_state=42, stratify=y_encoded
    )

    # Engine 1: Random Forest (captures high-order interactions)
    rf = RandomForestClassifier(
        n_estimators=160,
        max_depth=20,
        min_samples_split=2,
        random_state=42,
        n_jobs=-1
    )

    # Engine 2: Histogram Gradient Boosting (fine-grained decision boundaries)
    hgb = HistGradientBoostingClassifier(
        max_iter=150,
        max_depth=12,
        random_state=42
    )

    # Soft-Voting Ensemble (averages predicted class probability distributions)
    ensemble = VotingClassifier(
        estimators=[('rf', rf), ('hgb', hgb)],
        voting='soft'
    )

    print("Fitting Dual-Engine Ensemble...")
    ensemble.fit(X_train, y_train)

    y_pred = ensemble.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"\n>> Ensemble Test Accuracy: {acc * 100:.2f}% <<")

    print("\n" + "=" * 70)
    print("STEP 4: Exporting Production Model Artefact...")
    print("=" * 70)
    
    model_payload = {
        'model': ensemble,
        'scaler': scaler,
        'label_encoder': encoder,
        'features': features,
        'classes': encoder.classes_.tolist(),
        'crop_count': total_crops,
        'accuracy': float(acc),
        'trained_at': pd.Timestamp.now().isoformat()
    }

    # Save to local ml-service/models
    dest_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "crop_recommender.pkl"))
    joblib.dump(model_payload, dest_path)
    print(f"[OK] Saved local model to: {dest_path} ({os.path.getsize(dest_path) / 1024 / 1024:.2f} MB)")

    # Sync to hf-ml-space/models
    hf_dest = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "hf-ml-space", "models", "crop_recommender.pkl"))
    if os.path.exists(os.path.dirname(hf_dest)):
        joblib.dump(model_payload, hf_dest)
        print(f"[OK] Synced to Hugging Face Space: {hf_dest}")

    print("\nTraining completed successfully!")


if __name__ == "__main__":
    main()
