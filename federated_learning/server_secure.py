
from pathlib import Path
import torch

from federated_learning.model import HeartDiseaseModel
from federated_learning.client import train_hospital

from federated_learning.server import HOSPITALS

from federated_learning.secure_aggregation import (
    generate_pairwise_secrets,
    mask_client_parameters,
    aggregate_masked_updates,
)


def run_secure_round(
    global_parameters,
    pairwise_secrets,
    round_number,
    epochs=3,
    learning_rate=0.001,
):
    print(f"\nSECURE FEDERATED ROUND {round_number}")
    print("=" * 55)

    # Collect masked updates
    masked_updates = []
    total_samples = 0

    # Train each hospital locally
    for hospital in HOSPITALS:

        print(f"\nTraining {hospital}...")

        parameters, sample_count = train_hospital(
            hospital_name=hospital,
            global_parameters=global_parameters,
            epochs=epochs,
            learning_rate=learning_rate,
        )

        total_samples += sample_count

        # Apply pairwise masks to weighted parameters
        masked_parameters = mask_client_parameters(
            hospital=hospital,
            parameters=parameters,
            sample_count=sample_count,
            total_samples=total_samples_placeholder(),
            hospitals=HOSPITALS,
            pairwise_secrets=pairwise_secrets,
        )

        masked_updates.append(
            (masked_parameters, sample_count)
        )

    print("\nAggregating masked updates...")

    # Aggregate weighted masked parameters
    aggregated_parameters = aggregate_masked_updates(
        [update for update, _ in masked_updates],
        sum(samples for _, samples in masked_updates),
    )

    print("\nSECURE ROUND COMPLETED")
    print("Participating hospitals:", len(HOSPITALS))
    print("Total samples:", total_samples)

    return aggregated_parameters


def total_samples_placeholder():
    # Temporary placeholder: replaced in the next integration step.
    return 1


def main():

    TOTAL_ROUNDS = 10
    LOCAL_EPOCHS = 3
    LEARNING_RATE = 0.001

    print("\nMEDIFED - SECURE FEDERATED LEARNING")
    print("=" * 55)
    print("Hospitals:", len(HOSPITALS))
    print("Rounds:", TOTAL_ROUNDS)

    torch.manual_seed(42)

    global_model = HeartDiseaseModel()
    global_parameters = global_model.state_dict()

    pairwise_secrets = generate_pairwise_secrets(HOSPITALS)

    for round_number in range(1, TOTAL_ROUNDS + 1):

        global_parameters = run_secure_round(
            global_parameters=global_parameters,
            pairwise_secrets=pairwise_secrets,
            round_number=round_number,
            epochs=LOCAL_EPOCHS,
            learning_rate=LEARNING_RATE,
        )

    global_model.load_state_dict(global_parameters)

    project_root = Path(__file__).resolve().parent.parent
    results_dir = project_root / "results"
    results_dir.mkdir(exist_ok=True)

    model_path = results_dir / "global_model_secure.pth"

    torch.save(global_model.state_dict(), model_path)

    print("\nSECURE FEDERATED TRAINING COMPLETED")
    print("Global model saved:", model_path)


if __name__ == "__main__":
    main()

