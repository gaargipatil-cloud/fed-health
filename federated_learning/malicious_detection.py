
import torch


def calculate_update_norm(local_parameters, global_parameters):
    """
    Calculate the L2 norm of a hospital's model update.

    Update = Local parameters - Global parameters
    """

    squared_norm = 0.0

    for key in global_parameters:

        update = (
            local_parameters[key].detach()
            - global_parameters[key].detach()
        )

        squared_norm += torch.sum(update ** 2).item()

    return squared_norm ** 0.5


def detect_malicious_clients(client_updates, threshold_factor=2.0):
    """
    Flag clients whose update norm is unusually large.

    The threshold is based on the median update norm.
    """

    if not client_updates:
        raise ValueError("No client updates provided.")

    norms = {
        hospital: calculate_update_norm(parameters, global_parameters)
        for hospital, parameters, global_parameters in client_updates
    }

    norm_values = torch.tensor(list(norms.values()))

    median_norm = torch.median(norm_values).item()

    threshold = median_norm * threshold_factor

    suspicious_clients = []

    print("\nMALICIOUS CLIENT DETECTION")
    print("=" * 50)

    for hospital, norm in norms.items():

        suspicious = norm > threshold

        print(
            f"{hospital}: Update norm = {norm:.6f} | "
            f"{'SUSPICIOUS' if suspicious else 'NORMAL'}"
        )

        if suspicious:
            suspicious_clients.append(hospital)

    print("\nMedian update norm:", round(median_norm, 6))
    print("Detection threshold:", round(threshold, 6))

    return suspicious_clients, norms
