
from pathlib import Path
import random

import numpy as np
import pandas as pd
import torch

from .config import DISEASE_CONFIG, HOSPITALS, RANDOM_SEED
from .data import load_disease_data
from .model import DiseaseRiskModel
from .server import federated_averaging
from .client_fedprox import train_client_fedprox


PROJECT_ROOT = Path(__file__).resolve().parents[2]
RESULTS_DIR = PROJECT_ROOT / "results" / "multidisease" / "fedprox_mu_0_1"

NUM_ROUNDS = 10
LOCAL_EPOCHS = 3

# Initial FedProx configuration
MU = 0.1


def set_seed(seed=RANDOM_SEED):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def train_disease(disease):

    print("\n" + "=" * 65)
    print("FEDPROX TRAINING:", disease)
    print("MU:", MU)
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

            result = train_client_fedprox(
                X=local_data["X"],
                y=local_data["y"],
                global_parameters=global_parameters,
                local_epochs=LOCAL_EPOCHS,
                learning_rate=0.001,
                mu=MU,
                seed=RANDOM_SEED + round_number + hospital_index * 100
            )

            client_updates.append(result)

            print(
                f"  {hospital}: "
                f"loss={result['training_loss']:.4f}"
            )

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
            "average_training_loss": average_loss,
            "mu": MU
        })

        print(
            f"  Global average training loss: {average_loss:.4f}"
        )

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    model_path = RESULTS_DIR / f"{disease}_global_model.pth"

    torch.save({
        "disease": disease,
        "input_features": input_features,
        "model_state_dict": global_model.state_dict(),
        "rounds": NUM_ROUNDS,
        "local_epochs": LOCAL_EPOCHS,
        "algorithm": "FedProx",
        "mu": MU
    }, model_path)

    pd.DataFrame(history).to_csv(
        RESULTS_DIR / f"{disease}_training_history.csv",
        index=False
    )

    print("\nModel saved:", model_path)

    return history


def main():

    all_histories = []

    for disease in DISEASE_CONFIG:

        history = train_disease(disease)

        all_histories.extend(history)

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    pd.DataFrame(all_histories).to_csv(
        RESULTS_DIR / "all_diseases_training_history.csv",
        index=False
    )

    print("\n" + "=" * 65)
    print("ALL FEDPROX EXPERIMENTS COMPLETED")
    print("=" * 65)


if __name__ == "__main__":
    main()
