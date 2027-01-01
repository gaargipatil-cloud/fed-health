
from pathlib import Path

import torch
import numpy as np
import pandas as pd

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
RESULTS_DIR = ROOT / "results"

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


def load_model(model_path):
    model = HeartDiseaseModel()

    model.load_state_dict(
        torch.load(model_path, map_location="cpu")
    )

    model.eval()
    return model


def predict(model, X_test):
    with torch.no_grad():
        probabilities = torch.sigmoid(model(X_test))

        return (
            probabilities >= 0.5
        ).int().numpy().flatten()


def main():

    global_model = load_model(
        RESULTS_DIR / "global_model.pth"
    )

    dp_model = load_model(
        RESULTS_DIR / "global_model_dp_10rounds.pth"
    )

    all_labels = []
    predictions = {
        "Independent": [],
        "Federated": [],
        "Federated DP": [],
    }

    print("\nMEDIFED - THREE MODEL COMPARISON")
    print("=" * 65)

    for hospital in HOSPITALS:

        train_loader, X_test, y_test = load_hospital_data(
            hospital
        )

        labels = y_test.numpy().flatten().astype(int)

        # Independent hospital model
        local_path = (
            RESULTS_DIR
            / "local_nn_models"
            / f"{hospital}_model.pth"
        )

        local_model = load_model(local_path)

        predictions["Independent"].extend(
            predict(local_model, X_test)
        )

        # Non-private federated model
        predictions["Federated"].extend(
            predict(global_model, X_test)
        )

        # Differentially private federated model
        predictions["Federated DP"].extend(
            predict(dp_model, X_test)
        )

        all_labels.extend(labels)

        print(
            f"{hospital}: evaluated {len(labels)} test records"
        )

    all_labels = np.array(all_labels)

    print("\n" + "=" * 65)
    print("OVERALL PERFORMANCE")
    print("=" * 65)

    results = []

    for name, model_predictions in predictions.items():

        model_predictions = np.array(model_predictions)

        metrics = calculate_metrics(
            all_labels,
            model_predictions,
        )

        results.append({
            "Model": name,
            **metrics,
        })

        print(f"\n{name}")

        for metric, value in metrics.items():
            print(f"{metric}: {value:.4f} ({value:.2%})")

        print("Confusion Matrix:")
        print(
            confusion_matrix(
                all_labels,
                model_predictions,
                labels=[0, 1],
            )
        )

    results_df = pd.DataFrame(results)

    output_path = RESULTS_DIR / "three_model_comparison_10rounds.csv"

    results_df.to_csv(output_path, index=False)

    print("\nComparison saved to:", output_path)
    print("\nTotal test records:", len(all_labels))
    print("\nEvaluation completed successfully!")


if __name__ == "__main__":
    main()
