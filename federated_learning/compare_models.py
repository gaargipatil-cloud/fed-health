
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

GLOBAL_MODEL_PATH = ROOT / "results" / "global_model.pth"
LOCAL_MODEL_DIR = ROOT / "results" / "local_nn_models"

HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]


def calculate_metrics(labels, predictions):
    return {
        "Accuracy": accuracy_score(labels, predictions),
        "Precision": precision_score(
            labels, predictions, zero_division=0
        ),
        "Recall": recall_score(
            labels, predictions, zero_division=0
        ),
        "F1-score": f1_score(
            labels, predictions, zero_division=0
        ),
    }


def evaluate_model(model, X_test):
    model.eval()

    with torch.no_grad():
        logits = model(X_test)
        probabilities = torch.sigmoid(logits)
        predictions = (probabilities >= 0.5).int()

    return predictions.numpy().flatten()


def main():

    if not GLOBAL_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Global model not found: {GLOBAL_MODEL_PATH}"
        )

    global_model = HeartDiseaseModel()
    global_model.load_state_dict(
        torch.load(GLOBAL_MODEL_PATH, map_location="cpu")
    )

    all_labels = []
    all_global_predictions = []
    all_local_predictions = []

    print("\nMEDIFED - LOCAL VS FEDERATED COMPARISON")
    print("=" * 65)

    for hospital in HOSPITALS:

        local_model_path = (
            LOCAL_MODEL_DIR / f"{hospital}_model.pth"
        )

        if not local_model_path.exists():
            raise FileNotFoundError(
                f"Local model not found: {local_model_path}"
            )

        _, X_test, y_test = load_hospital_data(hospital)

        local_model = HeartDiseaseModel()
        local_model.load_state_dict(
            torch.load(local_model_path, map_location="cpu")
        )

        global_predictions = evaluate_model(
            global_model, X_test
        )

        local_predictions = evaluate_model(
            local_model, X_test
        )

        labels = y_test.numpy().flatten().astype(int)

        global_metrics = calculate_metrics(
            labels, global_predictions
        )

        local_metrics = calculate_metrics(
            labels, local_predictions
        )

        print(f"\n{hospital}")
        print("-" * 65)
        print(f"{'Metric':<15} {'Local Model':>15} {'Federated Model':>20}")

        for metric in global_metrics:
            print(
                f"{metric:<15}"
                f"{local_metrics[metric]:>14.2%}"
                f"{global_metrics[metric]:>19.2%}"
            )

        all_labels.extend(labels)
        all_global_predictions.extend(global_predictions)
        all_local_predictions.extend(local_predictions)

    # Combine predictions from all four hospitals
    all_labels = np.array(all_labels)
    all_global_predictions = np.array(all_global_predictions)
    all_local_predictions = np.array(all_local_predictions)

    local_overall = calculate_metrics(
        all_labels, all_local_predictions
    )

    global_overall = calculate_metrics(
        all_labels, all_global_predictions
    )

    print("\n" + "=" * 65)
    print("OVERALL PERFORMANCE")
    print("-" * 65)

    print(f"{'Metric':<15} {'Local Models':>15} {'Federated Model':>20}")

    for metric in local_overall:
        print(
            f"{metric:<15}"
            f"{local_overall[metric]:>14.2%}"
            f"{global_overall[metric]:>19.2%}"
        )

    print("\nLOCAL MODELS CONFUSION MATRIX")
    print(confusion_matrix(
        all_labels, all_local_predictions, labels=[0, 1]
    ))

    print("\nFEDERATED MODEL CONFUSION MATRIX")
    print(confusion_matrix(
        all_labels, all_global_predictions, labels=[0, 1]
    ))

    print("\nTotal test records:", len(all_labels))
    print("\nComparison completed successfully!")


if __name__ == "__main__":
    main()
