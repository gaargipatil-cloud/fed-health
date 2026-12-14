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

MODEL_PATHS = {
    "Standard FedAvg": ROOT / "results" / "global_model.pth",
    "Malicious-Defended FedAvg": ROOT / "results" / "global_model_malicious_test.pth",
}

HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]


def calculate_metrics(y_true, y_pred):
    return {
        "Accuracy": accuracy_score(y_true, y_pred),
        "Precision": precision_score(y_true, y_pred, zero_division=0),
        "Recall": recall_score(y_true, y_pred, zero_division=0),
        "F1-score": f1_score(y_true, y_pred, zero_division=0),
    }


def evaluate_model(model_path):
    model = HeartDiseaseModel()
    model.load_state_dict(torch.load(model_path, map_location="cpu"))
    model.eval()

    all_labels = []
    all_predictions = []

    for hospital in HOSPITALS:
        _, X_test, y_test = load_hospital_data(hospital)

        with torch.no_grad():
            probabilities = torch.sigmoid(model(X_test))
            predictions = (probabilities >= 0.5).int().numpy().flatten()

        labels = y_test.numpy().flatten().astype(int)

        all_labels.extend(labels)
        all_predictions.extend(predictions)

    return (
        calculate_metrics(
            np.array(all_labels),
            np.array(all_predictions),
        ),
        confusion_matrix(
            all_labels,
            all_predictions,
            labels=[0, 1],
        ),
    )


def main():
    results = {}

    print("\nMEDIFED - MALICIOUS DEFENCE EVALUATION")
    print("=" * 60)

    for name, path in MODEL_PATHS.items():
        if not path.exists():
            raise FileNotFoundError(f"Model not found: {path}")

        metrics, matrix = evaluate_model(path)
        results[name] = metrics

        print(f"\n{name}")
        print("-" * 45)

        for metric, value in metrics.items():
            print(f"{metric}: {value:.4f} ({value:.2%})")

        print("Confusion Matrix:")
        print(matrix)

    print("\n" + "=" * 60)
    print("FINAL MODEL COMPARISON")
    print("-" * 60)

    print(f"{'Metric':<15}{'Standard FedAvg':>20}{'Defended FedAvg':>22}")

    for metric in results["Standard FedAvg"]:
        standard = results["Standard FedAvg"][metric]
        defended = results["Malicious-Defended FedAvg"][metric]

        print(f"{metric:<15}{standard:>19.2%}{defended:>21.2%}")

    print("\nTotal test records: 740")
    print("Evaluation completed successfully!")


if __name__ == "__main__":
    main()
