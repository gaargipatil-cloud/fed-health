
from pathlib import Path

import numpy as np
import pandas as pd
import torch

from sklearn.model_selection import train_test_split
from torch.utils.data import DataLoader, TensorDataset


FEATURES = [
    "age",
    "systolic_bp",
    "cholesterol",
    "heart_rate",
    "bmi",
    "glucose",
]

TARGET = "heart_disease"

HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]

SHARED_STATS = None


def get_shared_normalization_stats():

    global SHARED_STATS

    if SHARED_STATS is not None:
        return SHARED_STATS

    root = Path(__file__).resolve().parent.parent

    total_sum = np.zeros(len(FEATURES), dtype=np.float64)
    total_squared_sum = np.zeros(len(FEATURES), dtype=np.float64)
    total_samples = 0

    for hospital in HOSPITALS:

        file_path = root / "datasets" / hospital / "patients.csv"

        if not file_path.exists():
            raise FileNotFoundError(
                f"Dataset not found: {file_path}"
            )

        data = pd.read_csv(file_path)

        X = data[FEATURES].to_numpy(dtype=np.float64)
        y = data[TARGET].to_numpy(dtype=np.float32)

        X_train, _, _, _ = train_test_split(
            X,
            y,
            test_size=0.2,
            random_state=42,
            stratify=y,
        )

        total_sum += X_train.sum(axis=0)
        total_squared_sum += np.square(X_train).sum(axis=0)
        total_samples += len(X_train)

    mean = total_sum / total_samples

    variance = (
        total_squared_sum / total_samples
    ) - np.square(mean)

    std = np.sqrt(np.maximum(variance, 1e-8))

    SHARED_STATS = (
        mean.astype(np.float32),
        std.astype(np.float32),
    )

    print("\nSHARED NORMALIZATION STATISTICS")
    print("-" * 45)

    for feature, feature_mean, feature_std in zip(
        FEATURES, mean, std
    ):
        print(
            f"{feature}: "
            f"mean={feature_mean:.3f}, "
            f"std={feature_std:.3f}"
        )

    print(f"Total training samples: {total_samples}")

    return SHARED_STATS


def load_hospital_data(hospital_name, batch_size=32):

    if hospital_name not in HOSPITALS:
        raise ValueError(f"Unknown hospital: {hospital_name}")

    root = Path(__file__).resolve().parent.parent
    file_path = root / "datasets" / hospital_name / "patients.csv"

    if not file_path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {file_path}"
        )

    data = pd.read_csv(file_path)

    X = data[FEATURES].to_numpy(dtype=np.float32)
    y = data[TARGET].to_numpy(dtype=np.float32)

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    # Use identical normalization statistics at every hospital.
    mean, std = get_shared_normalization_stats()

    X_train = ((X_train - mean) / std).astype(np.float32)
    X_test = ((X_test - mean) / std).astype(np.float32)

    print(f"\n--- {hospital_name} Feature Statistics ---")

    for i, feature in enumerate(FEATURES):
        print(
            f"{feature}: "
            f"mean={X_train[:, i].mean():.3f}, "
            f"std={X_train[:, i].std():.3f}"
        )

    train_dataset = TensorDataset(
        torch.tensor(X_train),
        torch.tensor(y_train).reshape(-1, 1),
    )

    train_loader = DataLoader(
        train_dataset,
        batch_size=batch_size,
        shuffle=True,
    )

    X_test_tensor = torch.tensor(X_test)
    y_test_tensor = torch.tensor(y_test).reshape(-1, 1)

    return train_loader, X_test_tensor, y_test_tensor
