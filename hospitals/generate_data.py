
from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent / "datasets"

HOSPITALS = {
    "hospital_a": {"samples": 1000, "age": (45, 80), "bp": (120, 180)},
    "hospital_b": {"samples": 800, "age": (35, 75), "bp": (110, 160)},
    "hospital_c": {"samples": 1200, "age": (25, 70), "bp": (100, 150)},
    "hospital_d": {"samples": 700, "age": (50, 90), "bp": (130, 190)},
}


def generate_hospital_data(name, config, seed):
    rng = np.random.default_rng(seed)
    n = config["samples"]

    age = rng.uniform(*config["age"], n)

    systolic_bp = rng.normal(
        sum(config["bp"]) / 2, 15, n
    ).clip(85, 220)

    cholesterol = rng.normal(210, 35, n).clip(100, 350)
    heart_rate = rng.normal(78, 12, n).clip(45, 150)
    bmi = rng.normal(26, 5, n).clip(15, 50)
    glucose = rng.normal(110, 25, n).clip(60, 250)

    # Stronger synthetic relationship between features and labels
    risk_score = (
        0.08 * (age - 55)
        + 0.05 * (systolic_bp - 135)
        + 0.02 * (cholesterol - 200)
        + 0.10 * (bmi - 25)
        + 0.025 * (glucose - 110)
        + 0.01 * (heart_rate - 75)
        + rng.normal(0, 0.35, n)
        - 0.78
    )

    probability = 1 / (1 + np.exp(-risk_score / 1.5))

    heart_disease = rng.binomial(1, probability)

    df = pd.DataFrame({
        "age": age,
        "systolic_bp": systolic_bp,
        "cholesterol": cholesterol,
        "heart_rate": heart_rate,
        "bmi": bmi,
        "glucose": glucose,
        "heart_disease": heart_disease,
    })

    hospital_dir = BASE_DIR / name
    hospital_dir.mkdir(parents=True, exist_ok=True)

    df.to_csv(hospital_dir / "patients.csv", index=False)

    print(f"\n{name}: {len(df)} records generated")
    print(f"Positive cases: {heart_disease.sum()}")
    print(f"Positive rate: {heart_disease.mean():.2%}")


def main():
    BASE_DIR.mkdir(parents=True, exist_ok=True)

    for index, (name, config) in enumerate(HOSPITALS.items()):
        generate_hospital_data(name, config, seed=42 + index)

    print("\nAll four hospital datasets generated successfully!")


if __name__ == "__main__":
    main()
