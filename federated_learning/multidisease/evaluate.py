
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)

from .config import DISEASE_CONFIG, HOSPITALS
from .data import load_disease_data, combine_hospital_data
from .model import DiseaseRiskModel


PROJECT_ROOT = Path(__file__).resolve().parents[2]
RESULTS_DIR = PROJECT_ROOT / "results" / "multidisease"


def calculate_metrics(y_true, probabilities):
    predictions = (probabilities >= 0.5).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_true,
        predictions,
        labels=[0, 1]
    ).ravel()

    try:
        auc = roc_auc_score(y_true, probabilities)
    except ValueError:
        auc = float("nan")

    return {
        "accuracy": accuracy_score(y_true, predictions),
        "precision": precision_score(
            y_true, predictions, zero_division=0
        ),
        "recall": recall_score(
            y_true, predictions, zero_division=0
        ),
        "f1": f1_score(
            y_true, predictions, zero_division=0
        ),
        "roc_auc": auc,
        "true_negative": tn,
        "false_positive": fp,
        "false_negative": fn,
        "true_positive": tp,
    }


def predict(model, X):
    model.eval()

    X_tensor = torch.tensor(X, dtype=torch.float32)

    with torch.no_grad():
        logits = model(X_tensor)
        probabilities = torch.sigmoid(logits).numpy().flatten()

    return probabilities


def evaluate_disease(disease):
    print("\n" + "=" * 65)
    print("EVALUATION:", disease)
    print("=" * 65)

    checkpoint_path = RESULTS_DIR / f"{disease}_global_model.pth"

    checkpoint = torch.load(
        checkpoint_path,
        map_location="cpu"
    )

    model = DiseaseRiskModel(
        input_features=checkpoint["input_features"]
    )

    model.load_state_dict(checkpoint["model_state_dict"])

    clients = load_disease_data(disease)

    # Evaluate each hospital independently
    hospital_results = []

    for hospital in HOSPITALS:
        test_data = clients[hospital]["test"]

        probabilities = predict(model, test_data["X"])

        metrics = calculate_metrics(
            test_data["y"],
            probabilities
        )

        metrics["disease"] = disease
        metrics["hospital"] = hospital

        hospital_results.append(metrics)

        print(
            f"\n{hospital}: "
            f"Accuracy={metrics['accuracy']:.4f}, "
            f"Precision={metrics['precision']:.4f}, "
            f"Recall={metrics['recall']:.4f}, "
            f"F1={metrics['f1']:.4f}, "
            f"ROC-AUC={metrics['roc_auc']:.4f}"
        )

    # Evaluate the complete combined test set
    X_test, y_test = combine_hospital_data(clients, "test")

    probabilities = predict(model, X_test)

    global_metrics = calculate_metrics(y_test, probabilities)

    global_metrics["disease"] = disease
    global_metrics["hospital"] = "All_Hospitals"

    # Majority-class baseline from training labels only
    _, y_train = combine_hospital_data(clients, "train")

    majority_class = int(np.mean(y_train) >= 0.5)

    baseline_predictions = np.full(
        len(y_test),
        majority_class
    )

    baseline_accuracy = accuracy_score(
        y_test,
        baseline_predictions
    )

    global_metrics["majority_baseline_accuracy"] = baseline_accuracy

    print("\n--- Combined Test Results ---")

    for metric in [
        "accuracy",
        "precision",
        "recall",
        "f1",
        "roc_auc"
    ]:
        print(f"{metric}: {global_metrics[metric]:.4f}")

    print("\nConfusion Matrix:")
    print(
        np.array([
            [
                global_metrics["true_negative"],
                global_metrics["false_positive"]
            ],
            [
                global_metrics["false_negative"],
                global_metrics["true_positive"]
            ]
        ])
    )

    print(f"\nMajority baseline accuracy: {baseline_accuracy:.4f}")

    return hospital_results, global_metrics


def main():
    all_hospital_results = []
    all_global_results = []

    for disease in DISEASE_CONFIG:
        hospital_results, global_metrics = evaluate_disease(disease)

        all_hospital_results.extend(hospital_results)
        all_global_results.append(global_metrics)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    pd.DataFrame(all_hospital_results).to_csv(
        RESULTS_DIR / "hospital_test_metrics.csv",
        index=False
    )

    pd.DataFrame(all_global_results).to_csv(
        RESULTS_DIR / "global_test_metrics.csv",
        index=False
    )

    print("\n" + "=" * 65)
    print("ALL MODEL EVALUATIONS COMPLETED")
    print("=" * 65)


if __name__ == "__main__":
    main()
