
from pathlib import Path

import torch
import pandas as pd

from federated_learning.multidisease.config import DISEASE_CONFIG
from federated_learning.multidisease.data import preprocess_dataframe
from federated_learning.multidisease.model import DiseaseRiskModel


PROJECT_ROOT = Path(__file__).resolve().parents[1]

MODEL_DIR = (
    PROJECT_ROOT
    / "results"
    / "multidisease"
    / "fedavg_1epoch_distinct_seeds"
)

DEVICE = torch.device("cpu")

MODELS = {}


def get_required_features(disease):
    config = DISEASE_CONFIG[disease]

    return (
        list(config["numeric"].keys())
        + list(config["categorical"].keys())
    )


def load_models():
    """Load all four trained global models."""

    for disease in DISEASE_CONFIG:
        model_path = MODEL_DIR / f"{disease}_global_model.pth"

        if not model_path.exists():
            raise FileNotFoundError(
                f"Model file not found: {model_path}"
            )

        checkpoint = torch.load(
            model_path,
            map_location=DEVICE
        )

        input_features = checkpoint["input_features"]

        model = DiseaseRiskModel(input_features)

        model.load_state_dict(
            checkpoint["model_state_dict"]
        )

        model.to(DEVICE)
        model.eval()

        MODELS[disease] = model

    return list(MODELS.keys())


def predict(disease, features):
    """Generate an experimental prediction for one patient."""

    if disease not in DISEASE_CONFIG:
        raise ValueError(f"Unknown disease: {disease}")

    if disease not in MODELS:
        raise RuntimeError("Models have not been loaded.")

    required = set(get_required_features(disease))
    supplied = set(features.keys())

    missing = required - supplied
    unexpected = supplied - required

    if missing:
        raise ValueError(
            f"Missing features: {sorted(missing)}"
        )

    if unexpected:
        raise ValueError(
            f"Unexpected features: {sorted(unexpected)}"
        )

    config = DISEASE_CONFIG[disease]

    # Validate numeric fields and configured bounds.
    for column, (lower, upper) in config["numeric"].items():
        try:
            value = float(features[column])
        except (TypeError, ValueError):
            raise ValueError(
                f"{column} must be numeric."
            )

        if not torch.isfinite(torch.tensor(value)).item():
            raise ValueError(
                f"{column} must be a finite number."
            )

        if value < lower or value > upper:
            raise ValueError(
                f"{column} must be between {lower} and {upper}."
            )

        features[column] = value

    # Validate categorical fields.
    for column, categories in config["categorical"].items():
        if features[column] not in categories:
            raise ValueError(
                f"{column} must be one of {categories}."
            )

    # Reuse exactly the training preprocessing.
    dataframe = pd.DataFrame([features])

    processed = preprocess_dataframe(dataframe, disease)

    tensor = torch.tensor(
        processed.to_numpy(),
        dtype=torch.float32,
        device=DEVICE
    )

    with torch.no_grad():
        logits = MODELS[disease](tensor)
        probability = torch.sigmoid(logits).item()

    return {
        "disease": disease,
        "experimental_risk_score": round(probability, 4),
        "model_type": "Federated Averaging (FedAvg)",
        "training_rounds": 10,
        "local_epochs": 1,
        "warning": (
            "Experimental result from synthetic data. "
            "Not a medical diagnosis."
        )
    }
