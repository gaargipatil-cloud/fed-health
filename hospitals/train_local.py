
"""
MedLink - Independent Hospital Model Training

Each hospital trains its own model using only its local dataset.
No patient records are transferred between hospitals.
"""

from pathlib import Path

import joblib
import pandas as pd

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "datasets"
RESULTS_DIR = ROOT_DIR / "results"

FEATURES = [
    "age",
    "systolic_bp",
    "cholesterol",
    "heart_rate",
    "bmi",
    "glucose",
]

TARGET = "heart_disease"


def train_hospital_model(hospital_name, dataset_path):
    print(f"\nTraining {hospital_name}...")

    # Load only this hospital's local dataset
    data = pd.read_csv(dataset_path)

    X = data[FEATURES]
    y = data[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    # Standardization and Logistic Regression
    model = Pipeline([
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(max_iter=1000)),
    ])

    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    metrics = {
        "hospital": hospital_name,
        "patients": len(data),
        "accuracy": accuracy_score(y_test, predictions),
        "precision": precision_score(
            y_test, predictions, zero_division=0
        ),
        "recall": recall_score(
            y_test, predictions, zero_division=0
        ),
        "f1_score": f1_score(
            y_test, predictions, zero_division=0
        ),
    }

    # Save the locally trained model
    model_dir = RESULTS_DIR / "local_models"
    model_dir.mkdir(parents=True, exist_ok=True)

    model_path = model_dir / f"{hospital_name}_model.joblib"
    joblib.dump(model, model_path)

    print(f"  Accuracy:  {metrics['accuracy']:.4f}")
    print(f"  Precision: {metrics['precision']:.4f}")
    print(f"  Recall:    {metrics['recall']:.4f}")
    print(f"  F1-score:  {metrics['f1_score']:.4f}")
    print(f"  Model saved: {model_path}")

    return metrics


def main():
    dataset_paths = sorted(DATA_DIR.glob("hospital_*/patients.csv"))

    if len(dataset_paths) != 4:
        raise RuntimeError(
            f"Expected 4 hospital datasets, found {len(dataset_paths)}"
        )

    all_metrics = []

    for dataset_path in dataset_paths:
        hospital_name = dataset_path.parent.name

        metrics = train_hospital_model(
            hospital_name,
            dataset_path,
        )

        all_metrics.append(metrics)

    # Save comparison results
    metrics_df = pd.DataFrame(all_metrics)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    metrics_path = RESULTS_DIR / "local_metrics.csv"
    metrics_df.to_csv(metrics_path, index=False)

    print("\n" + "=" * 55)
    print("MEDLINK - LOCAL MODEL PERFORMANCE")
    print("=" * 55)

    print(
        metrics_df[
            ["hospital", "accuracy", "precision", "recall", "f1_score"]
        ].to_string(index=False)
    )

    print(f"\nMetrics saved to: {metrics_path}")
    print("\nAll four hospitals trained independently!")


if __name__ == "__main__":
    main()
