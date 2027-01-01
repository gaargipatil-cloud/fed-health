
from pathlib import Path

import numpy as np
import pandas as pd

from .config import DISEASE_CONFIG, HOSPITALS

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_ROOT = PROJECT_ROOT / "datasets" / "multidisease"


def get_feature_names(disease):
    config = DISEASE_CONFIG[disease]

    numeric = list(config["numeric"].keys())

    categorical = [
        f"{column}_{category}"
        for column, categories in config["categorical"].items()
        for category in categories
    ]

    return numeric + categorical


def preprocess_dataframe(df, disease):
    config = DISEASE_CONFIG[disease]
    result = pd.DataFrame(index=df.index)

    for column, (lower, upper) in config["numeric"].items():
        values = pd.to_numeric(df[column], errors="raise")

        if ((values < lower) | (values > upper)).any():
            raise ValueError(
                f"{column} contains values outside configured bounds"
            )

        result[column] = (values - lower) / (upper - lower)

    for column, categories in config["categorical"].items():
        values = pd.Categorical(
            df[column],
            categories=categories
        )

        encoded = pd.get_dummies(
            values,
            prefix=column,
            dtype=float
        )

        encoded.index = df.index
        result = pd.concat([result, encoded], axis=1)

    expected = get_feature_names(disease)
    result = result.reindex(columns=expected, fill_value=0)

    return result.astype(np.float32)


def load_disease_data(disease):
    if disease not in DISEASE_CONFIG:
        raise ValueError(f"Unknown disease: {disease}")

    split_path = (
        DATA_ROOT / "splits" / disease /
        f"{disease}_all_hospitals_splits.csv"
    )

    df = pd.read_csv(split_path)

    clients = {}

    for hospital in HOSPITALS:
        hospital_df = df[df["hospital_id"] == hospital]

        clients[hospital] = {}

        for split in ["train", "val", "test"]:
            subset = hospital_df[
                hospital_df["split"] == split
            ].copy()

            X = preprocess_dataframe(subset, disease).to_numpy()
            y = subset["target"].to_numpy(dtype=np.float32)

            clients[hospital][split] = {
                "X": X,
                "y": y,
            }

    return clients


def combine_hospital_data(clients, split):
    X_parts = []
    y_parts = []

    for hospital in clients:
        X_parts.append(clients[hospital][split]["X"])
        y_parts.append(clients[hospital][split]["y"])

    return (
        np.concatenate(X_parts, axis=0),
        np.concatenate(y_parts, axis=0),
    )
