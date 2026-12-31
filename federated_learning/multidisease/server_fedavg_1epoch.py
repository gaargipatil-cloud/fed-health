
from pathlib import Path
import copy
import random

import numpy as np
import pandas as pd
import torch

from .config import DISEASE_CONFIG, HOSPITALS, RANDOM_SEED
from .data import load_disease_data
from .model import DiseaseRiskModel
from .client import train_client


PROJECT_ROOT = Path(__file__).resolve().parents[2]
LOCAL_EPOCHS = 1

RESULTS_DIR = PROJECT_ROOT / "results" / "multidisease" / "fedavg_30rounds"

NUM_ROUNDS = 30
LOCAL_EPOCHS = 1


def set_seed(seed=RANDOM_SEED):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def federated_averaging(client_updates):
    """
    Combine client model parameters using sample-weighted FedAvg.
    """

    total_samples = sum(
        update["num_samples"] for update in client_updates
    )

    global_parameters = {}

    for key in client_updates[0]["parameters"]:
        weighted_parameter = None

        for update in client_updates:
            weight = update["num_samples"] / total_samples
            parameter = update["parameters"][key]

            contribution = parameter * weight

            if weighted_parameter is None:
                weighted_parameter = contribution.clone()
            else:
                weighted_parameter += contribution

        global_parameters[key] = weighted_parameter

    return global_parameters


def train_disease(disease):
    if disease not in DISEASE_CONFIG:
        raise ValueError(f"Unknown disease: {disease}")

    print("\n" + "=" * 65)
    print("FEDERATED TRAINING:", disease)
    print("=" * 65)

    set_seed()

    clients = load_disease_data(disease)

    input_features = clients[HOSPITALS[0]]["train"]["X"].shape[1]

    global_model = DiseaseRiskModel(input_features)

    history = []

    for round_number in range(1, NUM_ROUNDS + 1):

        print(f"\nRound {round_number}/{NUM_ROUNDS}")

        global_parameters = {
            key: value.detach().cpu().clone()
            for key, value in global_model.state_dict().items()
        }

        client_updates = []

        for hospital_index, hospital in enumerate(HOSPITALS):
            local_data = clients[hospital]["train"]

            result = train_client(
                X=local_data["X"],
                y=local_data["y"],
                global_parameters=global_parameters,
                local_epochs=LOCAL_EPOCHS,
                seed=RANDOM_SEED + round_number + hospital_index * 100
            )

            client_updates.append(result)

            print(
                f"  {hospital}: "
                f"loss={result['training_loss']:.4f}"
            )

        # Aggregate the four hospital models
        new_global_parameters = federated_averaging(
            client_updates
        )

        global_model.load_state_dict(new_global_parameters)

        average_loss = sum(
            update["training_loss"] * update["num_samples"]
            for update in client_updates
        ) / sum(
            update["num_samples"]
            for update in client_updates
        )

        history.append({
            "disease": disease,
            "round": round_number,
            "average_training_loss": average_loss
        })

        print(f"  Global average training loss: {average_loss:.4f}")

    # Save the final global model
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    model_path = RESULTS_DIR / f"{disease}_global_model.pth"

    torch.save({
        "disease": disease,
        "input_features": input_features,
        "model_state_dict": global_model.state_dict(),
        "rounds": NUM_ROUNDS,
        "local_epochs": LOCAL_EPOCHS
    }, model_path)

    history_path = RESULTS_DIR / f"{disease}_training_history.csv"

    pd.DataFrame(history).to_csv(history_path, index=False)

    print("\nTraining completed:", disease)
    print("Model saved:", model_path)

    return global_model, history


def main():
    all_histories = []

    for disease in DISEASE_CONFIG:
        _, history = train_disease(disease)
        all_histories.extend(history)

    combined_history = pd.DataFrame(all_histories)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    combined_history.to_csv(
        RESULTS_DIR / "all_diseases_training_history.csv",
        index=False
    )

    print("\n" + "=" * 65)
    print("ALL FOUR FEDERATED TRAINING EXPERIMENTS COMPLETED")
    print("=" * 65)


if __name__ == "__main__":
    main()
