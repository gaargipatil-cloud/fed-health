
from pathlib import Path

import numpy as np
import torch

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)

from federated_learning.model import HeartDiseaseModel
from federated_learning.data_loader import load_hospital_data


ROOT = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT / "results" / "global_model_secure.pth"

HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]


def calculate_metrics(y_true, y_pred):
    return {
        "Accuracy": accuracy_score(y_true, y_pred),
        "Precision": precision_score(
            y_true, y_pred, zero_division=0
        ),
        "Recall": recall_score(
            y_true, y_pred, zero_division=0
        ),
        "F1-score": f1_score(
            y_true, y_pred, zero_division=0
        ),
    }


def print_metrics(name, metrics):
    print(f"\n{name}")
    print("-" * 45)

    for metric, value in metrics.items():
        print(f"{metric}: {value:.4f} ({value:.2%})")


def main():

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Global model not found: {MODEL_PATH}"
        )

    model = HeartDiseaseModel()

    model.load_state_dict(
        torch.load(MODEL_PATH, map_location="cpu")
    )

    model.eval()

    all_labels = []
    all_predictions = []
    all_baseline_predictions = []

    print("\nMEDIFED - GLOBAL MODEL EVALUATION")
    print("=" * 55)

    for hospital in HOSPITALS:

        train_loader, X_test, y_test = load_hospital_data(
            hospital
        )

        # Evaluate global model
        with torch.no_grad():
            logits = model(X_test)
            probabilities = torch.sigmoid(logits)

            predictions = (
                probabilities >= 0.5
            ).int().numpy().flatten()

        # Prediction diagnostics
        print(f"\n{hospital} Prediction Diagnostics")
        print("-" * 45)

        print(
            "Minimum probability:",
            probabilities.min().item()
        )
        print(
            "Maximum probability:",
            probabilities.max().item()
        )
        print(
            "Mean probability:",
            probabilities.mean().item()
        )
        print(
            "Predicted positive:",
            int(predictions.sum()),
            "/",
            len(predictions)
        )

        labels = y_test.numpy().flatten().astype(int)

        # Calculate majority-class baseline
        y_train = (
            train_loader.dataset.tensors[1]
            .numpy()
            .flatten()
        )

        majority_class = int(
            np.bincount(y_train.astype(int)).argmax()
        )

        baseline_predictions = np.full(
            len(labels), majority_class
        )

        model_metrics = calculate_metrics(
            labels, predictions
        )

        baseline_metrics = calculate_metrics(
            labels, baseline_predictions
        )

        print_metrics(
            f"{hospital} - Global Model",
            model_metrics,
        )

        print_metrics(
            f"{hospital} - Majority Baseline",
            baseline_metrics,
        )

        all_labels.extend(labels)
        all_predictions.extend(predictions)
        all_baseline_predictions.extend(
            baseline_predictions
        )

    # Overall evaluation
    all_labels = np.array(all_labels)
    all_predictions = np.array(all_predictions)
    all_baseline_predictions = np.array(
        all_baseline_predictions
    )

    global_metrics = calculate_metrics(
        all_labels, all_predictions
    )

    baseline_metrics = calculate_metrics(
        all_labels, all_baseline_predictions
    )

    print("\n" + "=" * 55)
    print("OVERALL GLOBAL MODEL PERFORMANCE")

    print_metrics(
        "Federated Global Model",
        global_metrics,
    )

    print_metrics(
        "Combined Local Majority Baseline",
        baseline_metrics,
    )

    print("\nGLOBAL MODEL CONFUSION MATRIX")

    print(
        confusion_matrix(
            all_labels,
            all_predictions,
            labels=[0, 1],
        )
    )

    print("\nTotal test records:", len(all_labels))
    print("\nEvaluation completed successfully!")


if __name__ == "__main__":
    main()
