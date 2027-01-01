
import secrets
import torch


def generate_pairwise_secrets(hospitals):
    """
    Generate a shared secret for every pair of hospitals.

    Educational simulation only: a real system must establish
    these secrets privately between the respective hospitals.
    """

    pairwise_secrets = {}

    for i in range(len(hospitals)):
        for j in range(i + 1, len(hospitals)):
            pair = (hospitals[i], hospitals[j])
            pairwise_secrets[pair] = secrets.randbits(63)

    return pairwise_secrets


def generate_mask(shape, secret, dtype):
    """
    Generate a reproducible mask from a shared secret.

    This uses PyTorch's random generator for demonstration,
    not a cryptographically secure pseudorandom generator.
    """

    generator = torch.Generator(device="cpu")
    generator.manual_seed(secret)

    return torch.randn(
        shape,
        generator=generator,
        dtype=dtype,
    )


def mask_client_parameters(
    hospital,
    parameters,
    sample_count,
    total_samples,
    hospitals,
    pairwise_secrets,
):
    """
    Weight and mask one hospital's model parameters.

    Pairwise masks use opposite signs so they cancel
    when all participating hospitals are aggregated.
    """

    if sample_count <= 0 or total_samples <= 0:
        raise ValueError("Sample counts must be positive.")

    masked_parameters = {}

    hospital_index = hospitals.index(hospital)

    for key, tensor in parameters.items():

        weighted_tensor = tensor.detach().clone() * sample_count

        for peer_index, peer in enumerate(hospitals):

            if peer == hospital:
                continue

            pair = tuple(sorted((hospital, peer)))
            secret = pairwise_secrets[pair]

            mask = generate_mask(
                tensor.shape,
                secret,
                tensor.dtype,
            )

            if hospital_index < peer_index:
                weighted_tensor += mask
            else:
                weighted_tensor -= mask

        masked_parameters[key] = weighted_tensor

    return masked_parameters


def aggregate_masked_updates(masked_updates, total_samples):
    """
    Aggregate masked weighted parameters.

    Pairwise masks cancel when all participating hospitals
    are included.
    """

    if not masked_updates:
        raise ValueError("No hospital updates received.")

    if total_samples <= 0:
        raise ValueError("Total samples must be positive.")

    first_update = masked_updates[0]
    aggregated_parameters = {}

    for key in first_update:

        total = torch.zeros_like(first_update[key])

        for update in masked_updates:

            if key not in update:
                raise ValueError(f"Missing parameter: {key}")

            total += update[key]

        aggregated_parameters[key] = total / total_samples

    return aggregated_parameters
