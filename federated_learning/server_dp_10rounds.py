
import csv
from pathlib import Path

import torch
from opacus import PrivacyEngine

from federated_learning.model import HeartDiseaseModel
from federated_learning.client import train_hospital_dp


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
    privacy_engines,
    round_number,
    epochs=3,
    learning_rate=0.001,
    noise_multiplier=1.0,
    max_grad_norm=1.0,
    delta=1e-5,
):
    print(f"\nDP FEDERATED ROUND {round_number}")
    print("=" * 60)

    client_results = []
    privacy_records = []

    for hospital in HOSPITALS:
        print(f"\nStarting {hospital}...")

        parameters, sample_count, epsilon, delta_value = train_hospital_dp(
            hospital_name=hospital,
            global_parameters=global_parameters,
            epochs=epochs,
            learning_rate=learning_rate,
            noise_multiplier=noise_multiplier,
            max_grad_norm=max_grad_norm,
            delta=delta,
            privacy_engine=privacy_engines[hospital],
        )

        client_results.append((parameters, sample_count))

        privacy_records.append({
            "round": round_number,
            "hospital": hospital,
            "samples": sample_count,
            "epsilon": epsilon,
            "delta": delta_value,
            "noise_multiplier": noise_multiplier,
            "max_grad_norm": max_grad_norm,
        })

    print("\nAggregating private hospital updates...")

    updated_global_parameters = fedavg(client_results)

    print("\nROUND COMPLETED")
    print("-" * 60)
    print("Participating hospitals:", len(client_results))
    print(
        "Total training samples:",
        sum(samples for _, samples in client_results),
    )
    print("Aggregation method: FedAvg")

    return updated_global_parameters, privacy_records


def main():
    TOTAL_ROUNDS = 10
    LOCAL_EPOCHS = 3
    LEARNING_RATE = 0.001
    NOISE_MULTIPLIER = 1.0
    MAX_GRAD_NORM = 1.0
    DELTA = 1e-5

    print("\nMEDIFED - DIFFERENTIALLY PRIVATE FEDERATED LEARNING")
    print("=" * 60)
    print("Hospitals:", len(HOSPITALS))
    print("Federated rounds:", TOTAL_ROUNDS)
    print("Local epochs:", LOCAL_EPOCHS)
    print("Noise multiplier:", NOISE_MULTIPLIER)
    print("Maximum gradient norm:", MAX_GRAD_NORM)

    torch.manual_seed(42)

    # One persistent privacy accountant per hospital
    privacy_engines = {
        hospital: PrivacyEngine()
        for hospital in HOSPITALS
    }

    global_model = HeartDiseaseModel()
    global_parameters = global_model.state_dict()

    all_privacy_records = []

    for round_number in range(1, TOTAL_ROUNDS + 1):
        global_parameters, round_records = run_federated_round(
            global_parameters=global_parameters,
            privacy_engines=privacy_engines,
            round_number=round_number,
            epochs=LOCAL_EPOCHS,
            learning_rate=LEARNING_RATE,
            noise_multiplier=NOISE_MULTIPLIER,
            max_grad_norm=MAX_GRAD_NORM,
            delta=DELTA,
        )

        all_privacy_records.extend(round_records)

    # Load final parameters into global model
    global_model.load_state_dict(global_parameters)

    project_root = Path(__file__).resolve().parent.parent
    results_dir = project_root / "results"
    results_dir.mkdir(exist_ok=True)

    # Save final DP model
    model_path = results_dir / "global_model_dp_10rounds.pth"
    torch.save(global_model.state_dict(), model_path)

    # Save privacy accounting report
    report_path = results_dir / "privacy_metrics_10rounds.csv"

    with open(report_path, "w", newline="") as file:
        fieldnames = [
            "round",
            "hospital",
            "samples",
            "epsilon",
            "delta",
            "noise_multiplier",
            "max_grad_norm",
        ]

        writer = csv.DictWriter(
            file,
            fieldnames=fieldnames,
        )

        writer.writeheader()
        writer.writerows(all_privacy_records)

    print("\n" + "=" * 60)
    print("MEDIFED DP TRAINING COMPLETED")
    print("=" * 60)
    print("Federated rounds:", TOTAL_ROUNDS)
    print("Global model saved:", model_path)
    print("Privacy report saved:", report_path)

    print("\nFINAL CUMULATIVE PRIVACY BUDGETS")
    print("-" * 60)

    for hospital in HOSPITALS:
        final_record = [
            record for record in all_privacy_records
            if record["hospital"] == hospital
        ][-1]

        print(
            f"{hospital}: "
            f"epsilon={final_record['epsilon']:.4f}, "
            f"delta={final_record['delta']}"
        )


if __name__ == "__main__":
    main()
