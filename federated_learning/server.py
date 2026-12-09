
from pathlib import Path
import torch

from federated_learning.model import HeartDiseaseModel
from federated_learning.client import train_hospital


HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]


def fedavg(client_parameters):
    """
    Perform weighted Federated Averaging.
    """

    total_samples = sum(
        samples for _, samples in client_parameters
    )

    if total_samples <= 0:
        raise ValueError("Total training samples must be positive.")

    global_parameters = {}

    for key in client_parameters[0][0]:
        weighted_sum = torch.zeros_like(
            client_parameters[0][0][key]
        )

        for parameters, samples in client_parameters:
            weighted_sum += parameters[key] * samples

        global_parameters[key] = weighted_sum / total_samples

    return global_parameters


def run_federated_round(
    global_parameters,
    epochs=5,
    learning_rate=0.001,
    round_number=1,
):
    """
    Run one complete federated learning round.
    """

    print(f"\nFEDERATED ROUND {round_number}")
    print("=" * 55)

    client_results = []

    for hospital in HOSPITALS:

        print(f"\nStarting {hospital}...")

        parameters, sample_count = train_hospital(
            hospital_name=hospital,
            global_parameters=global_parameters,
            epochs=epochs,
            learning_rate=learning_rate,
        )

        client_results.append(
            (parameters, sample_count)
        )

    print("\nAggregating hospital model updates...")

    updated_global_parameters = fedavg(client_results)

    total_samples = sum(
        samples for _, samples in client_results
    )

    print("\nROUND COMPLETED")
    print("-" * 55)
    print("Participating hospitals:", len(client_results))
    print("Total training samples:", total_samples)
    print("Aggregation method: FedAvg")

    return updated_global_parameters


def main():

    # Experiment settings
    TOTAL_ROUNDS = 10
    LOCAL_EPOCHS = 3
    LEARNING_RATE = 0.001

    print("\nMEDIFED - MULTI-ROUND FEDERATED LEARNING")
    print("=" * 55)
    print("Hospitals:", len(HOSPITALS))
    print("Federated rounds:", TOTAL_ROUNDS)
    print("Local epochs:", LOCAL_EPOCHS)
    print("Learning rate:", LEARNING_RATE)

    # Initialize global model
    torch.manual_seed(42)
    global_model = HeartDiseaseModel()

    global_parameters = global_model.state_dict()

    # Run multiple federated rounds
    for round_number in range(1, TOTAL_ROUNDS + 1):

        global_parameters = run_federated_round(
            global_parameters=global_parameters,
            epochs=LOCAL_EPOCHS,
            learning_rate=LEARNING_RATE,
            round_number=round_number,
        )

    # Load final aggregated parameters
    global_model.load_state_dict(global_parameters)

    # Save global model
    project_root = Path(__file__).resolve().parent.parent
    results_dir = project_root / "results"
    results_dir.mkdir(exist_ok=True)

    model_path = results_dir / "global_model.pth"

    torch.save(global_model.state_dict(), model_path)

    print("\n" + "=" * 55)
    print("MEDIFED TRAINING COMPLETED")
    print("=" * 55)
    print("Total federated rounds:", TOTAL_ROUNDS)
    print("Participating hospitals:", len(HOSPITALS))
    print("Global model saved at:", model_path)


if __name__ == "__main__":
    main()
