
from pathlib import Path

import torch
import torch.nn as nn
import torch.optim as optim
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
MODEL_DIR = RESULTS_DIR / "local_nn_models"

HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]

EPOCHS = 30
LEARNING_RATE = 0.001
RANDOM_SEED = 42


def train_independent_model(hospital_name):

    # Ensure reproducible training
    torch.manual_seed(RANDOM_SEED)

    print(f"\nTraining {hospital_name} independently...")
    print("-" * 55)

    train_loader, X_test, y_test = load_hospital_data(
        hospital_name
    )

    # Check class distribution
    train_labels = train_loader.dataset.tensors[1].numpy().flatten()
    test_labels = y_test.numpy().flatten()

    print(
        f"Training positive rate: "
        f"{train_labels.mean() * 100:.2f}%"
    )
    print(
        f"Testing positive rate: "
        f"{test_labels.mean() * 100:.2f}%"
    )

    # Create a fresh model for this hospital
    model = HeartDiseaseModel()

    criterion = nn.BCEWithLogitsLoss()

    optimizer = optim.Adam(
        model.parameters(),
        lr=LEARNING_RATE,
    )

    # Independent local training
    model.train()

    for epoch in range(EPOCHS):

        total_loss = 0.0

        for features, labels in train_loader:

            optimizer.zero_grad()

            outputs = model(features)

            loss = criterion(outputs, labels)

            loss.backward()

            optimizer.step()

            total_loss += loss.item()

        average_loss = total_loss / len(train_loader)

        print(
            f"Epoch {epoch + 1}/{EPOCHS} | "
            f"Loss: {average_loss:.4f}"
        )

    # Evaluate on the hospital's test dataset
    model.eval()

    with torch.no_grad():

        probabilities = torch.sigmoid(model(X_test))

        predictions = (
            probabilities >= 0.5
        ).int().numpy().flatten()

    labels = y_test.numpy().flatten().astype(int)

    # Prediction diagnostics
    print("\nPrediction Diagnostics")
    print("-" * 35)

    print(
        f"Predicted positive: "
        f"{int(predictions.sum())}/{len(predictions)}"
    )

    print(
        f"Actual positive: "
        f"{int(labels.sum())}/{len(labels)}"
    )

    print(
        f"Mean probability: "
        f"{probabilities.mean().item():.4f}"
    )

    print(
        f"Minimum probability: "
        f"{probabilities.min().item():.4f}"
    )

    print(
        f"Maximum probability: "
        f"{probabilities.max().item():.4f}"
    )

    print(
        f"Probability standard deviation: "
        f"{probabilities.std().item():.4f}"
    )

    # Calculate evaluation metrics
    metrics = {
        "hospital": hospital_name,
        "accuracy": accuracy_score(labels, predictions),
        "precision": precision_score(
            labels, predictions, zero_division=0
        ),
        "recall": recall_score(
            labels, predictions, zero_division=0
        ),
        "f1_score": f1_score(
            labels, predictions, zero_division=0
        ),
    }

    # Confusion matrix
    matrix = confusion_matrix(
        labels,
        predictions,
        labels=[0, 1],
    )

    print("\nConfusion Matrix")
    print("                 Predicted")
    print("                 0      1")
    print(f"Actual 0       {matrix[0][0]:<6} {matrix[0][1]}")
    print(f"Actual 1       {matrix[1][0]:<6} {matrix[1][1]}")

    # Save the independent model
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    model_path = MODEL_DIR / f"{hospital_name}_model.pth"

    torch.save(model.state_dict(), model_path)

    print("\nIndependent Model Results")

    for metric, value in metrics.items():

        if metric != "hospital":
            print(f"{metric}: {value:.4f}")

    print(f"Model saved: {model_path}")

    return metrics


def main():

    print("\nMEDIFED - INDEPENDENT NEURAL NETWORK TRAINING")
    print("=" * 60)

    all_metrics = []

    for hospital in HOSPITALS:

        metrics = train_independent_model(hospital)

        all_metrics.append(metrics)

    # Save metrics
    metrics_df = pd.DataFrame(all_metrics)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    metrics_path = RESULTS_DIR / "local_nn_metrics.csv"

    metrics_df.to_csv(metrics_path, index=False)

    print("\n" + "=" * 60)
    print("INDEPENDENT TRAINING COMPLETED")
    print("=" * 60)

    print(metrics_df.to_string(index=False))

    print(f"\nMetrics saved: {metrics_path}")


if __name__ == "__main__":
   main()
