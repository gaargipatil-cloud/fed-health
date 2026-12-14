
from pathlib import Path
import torch

from federated_learning.model import HeartDiseaseModel
from federated_learning.client import train_hospital
from federated_learning.server import HOSPITALS, fedavg
from federated_learning.malicious_detection import detect_malicious_clients


def simulate_malicious_update(local_parameters, global_parameters):
    """
    Artificially amplify a hospital's model update.
    This simulates a suspicious client for testing.
    """

    corrupted_parameters = {}

    for key in global_parameters:
        update = local_parameters[key] - global_parameters[key]

        corrupted_parameters[key] = (
            global_parameters[key] + update * 10.0
        )

    return corrupted_parameters


def run_malicious_round(
    global_parameters,
    round_number,
    epochs=3,
    learning_rate=0.001,
):

    print(f"\nMALICIOUS-CLIENT FEDERATED ROUND {round_number}")
    print("=" * 55)

    client_results = []
    client_updates = []

    for hospital in HOSPITALS:

        print(f"\nTraining {hospital}...")

        local_parameters, sample_count = train_hospital(
            hospital_name=hospital,
            global_parameters=global_parameters,
            epochs=epochs,
            learning_rate=learning_rate,
        )

        # Simulate hospital_c sending an amplified update.
        if hospital == "hospital_c":
            print("SIMULATING MALICIOUS UPDATE FROM hospital_c")

            local_parameters = simulate_malicious_update(
                local_parameters,
                global_parameters,
            )

        client_results.append(
            (hospital, local_parameters, sample_count)
        )

        client_updates.append(
            (hospital, local_parameters, global_parameters)
        )

    # Detect suspicious clients.
    suspicious_clients, norms = detect_malicious_clients(
        client_updates,
        threshold_factor=2.0,
    )

    # Exclude flagged clients before aggregation.
    accepted_updates = [
        (parameters, samples)
        for hospital, parameters, samples in client_results
        if hospital not in suspicious_clients
    ]

    if not accepted_updates:
        raise RuntimeError("No clients remain for aggregation.")

    print("\nAGGREGATION REPORT")
    print("-" * 50)
    print("Accepted hospitals:", len(accepted_updates))
    print("Rejected hospitals:", suspicious_clients)

    updated_parameters = fedavg(accepted_updates)

    return updated_parameters


def main():

    TOTAL_ROUNDS = 10
    LOCAL_EPOCHS = 3
    LEARNING_RATE = 0.001

    torch.manual_seed(42)

    global_model = HeartDiseaseModel()
    global_parameters = global_model.state_dict()

    print("\nMEDIFED - MALICIOUS CLIENT DEFENCE")
    print("=" * 55)
    print("Hospitals:", len(HOSPITALS))
    print("Rounds:", TOTAL_ROUNDS)
    print("Simulated malicious hospital: hospital_c")

    for round_number in range(1, TOTAL_ROUNDS + 1):

        global_parameters = run_malicious_round(
            global_parameters,
            round_number,
            epochs=LOCAL_EPOCHS,
            learning_rate=LEARNING_RATE,
        )

    global_model.load_state_dict(global_parameters)

    project_root = Path(__file__).resolve().parent.parent
    results_dir = project_root / "results"
    results_dir.mkdir(exist_ok=True)

    model_path = results_dir / "global_model_malicious_test.pth"

    torch.save(global_model.state_dict(), model_path)

    print("\nMALICIOUS-CLIENT EXPERIMENT COMPLETED")
    print("Global model saved:", model_path)


if __name__ == "__main__":
    main()
