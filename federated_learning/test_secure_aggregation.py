
import torch

from federated_learning.secure_aggregation import (
    generate_pairwise_secrets,
    mask_client_parameters,
    aggregate_masked_updates,
)


HOSPITALS = [
    "hospital_a",
    "hospital_b",
    "hospital_c",
    "hospital_d",
]

SAMPLE_COUNTS = [100, 80, 120, 70]
TOTAL_SAMPLES = sum(SAMPLE_COUNTS)


def main():

    torch.manual_seed(42)

    # Simulated model parameters from four hospitals
    client_parameters = []

    for i, hospital in enumerate(HOSPITALS):
        parameters = {
            "layer1.weight": torch.randn(4, 6) + i,
            "layer1.bias": torch.randn(4) + i,
        }

        client_parameters.append(parameters)

    # Calculate ordinary FedAvg as our reference
    expected = {}

    for key in client_parameters[0]:

        weighted_sum = torch.zeros_like(
            client_parameters[0][key]
        )

        for parameters, samples in zip(
            client_parameters, SAMPLE_COUNTS
        ):
            weighted_sum += parameters[key] * samples

        expected[key] = weighted_sum / TOTAL_SAMPLES

    # Generate pairwise secrets
    secrets = generate_pairwise_secrets(HOSPITALS)

    # Mask every hospital's parameters
    masked_updates = []

    for hospital, parameters, samples in zip(
        HOSPITALS, client_parameters, SAMPLE_COUNTS
    ):

        masked = mask_client_parameters(
            hospital=hospital,
            parameters=parameters,
            sample_count=samples,
            total_samples=TOTAL_SAMPLES,
            hospitals=HOSPITALS,
            pairwise_secrets=secrets,
        )

        masked_updates.append(masked)

    # Aggregate masked parameters
    actual = aggregate_masked_updates(
        masked_updates,
        TOTAL_SAMPLES,
    )

    # Compare secure aggregation with ordinary FedAvg
    print("\nMEDIFED - SECURE AGGREGATION TEST")
    print("=" * 50)

    all_passed = True

    for key in expected:

        difference = torch.max(
            torch.abs(expected[key] - actual[key])
        ).item()

        passed = torch.allclose(
            expected[key],
            actual[key],
            atol=1e-5,
            rtol=1e-5,
        )

        print(f"\nParameter: {key}")
        print(f"Maximum difference: {difference:.10f}")
        print(f"Test result: {'PASS' if passed else 'FAIL'}")

        all_passed = all_passed and passed

    print("\n" + "=" * 50)

    if all_passed:
        print("SUCCESS: Pairwise masks cancelled correctly.")
        print("Secure aggregation matches ordinary FedAvg.")
    else:
        print("FAILED: Aggregated parameters do not match.")


if __name__ == "__main__":
    main()
