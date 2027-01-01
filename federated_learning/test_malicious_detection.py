
import torch

from federated_learning.model import HeartDiseaseModel
from federated_learning.malicious_detection import (
    calculate_update_norm,
    detect_malicious_clients,
)


def main():

    torch.manual_seed(42)

    model = HeartDiseaseModel()
    global_parameters = model.state_dict()

    client_updates = []

    hospitals = [
        "hospital_a",
        "hospital_b",
        "hospital_c",
        "hospital_d",
    ]

    # Simulate normal hospital updates.
    for hospital in hospitals:

        local_parameters = {
            key: value.clone()
            for key, value in global_parameters.items()
        }

        for key in local_parameters:
            local_parameters[key] += torch.randn_like(
                local_parameters[key]
            ) * 0.01

        client_updates.append(
            (hospital, local_parameters, global_parameters)
        )

    # Simulate one suspicious hospital.
    malicious_parameters = {
        key: value.clone()
        for key, value in global_parameters.items()
    }

    for key in malicious_parameters:
        malicious_parameters[key] += torch.randn_like(
            malicious_parameters[key]
        ) * 1.0

    client_updates[2] = (
        "hospital_c",
        malicious_parameters,
        global_parameters,
    )

    print("MEDIFED - MALICIOUS CLIENT TEST")

    suspicious_clients, norms = detect_malicious_clients(
        client_updates,
        threshold_factor=2.0,
    )

    print("\nEXPECTED: hospital_c")
    print("DETECTED:", suspicious_clients)

    if "hospital_c" in suspicious_clients:
        print("\nTEST PASSED")
    else:
        print("\nTEST FAILED")


if __name__ == "__main__":
    main()
