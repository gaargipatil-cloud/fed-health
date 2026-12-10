
import torch
import torch.nn as nn
import torch.optim as optim
from opacus import PrivacyEngine

from federated_learning.model import HeartDiseaseModel
from federated_learning.data_loader import load_hospital_data


def train_hospital(
    hospital_name,
    global_parameters=None,
    epochs=5,
    learning_rate=0.001,
):
    """
    Simulate local training at one hospital.
    Returns updated model parameters and sample count.
    """

    train_loader, X_test, y_test = load_hospital_data(
        hospital_name
    )

    model = HeartDiseaseModel()

    if global_parameters is not None:
        model.load_state_dict(global_parameters)

    criterion = nn.BCEWithLogitsLoss()

    optimizer = optim.Adam(
        model.parameters(),
        lr=learning_rate,
    )

    model.train()

    for epoch in range(epochs):
        total_loss = 0.0

        for features, labels in train_loader:
            optimizer.zero_grad()

            outputs = model(features)
            loss = criterion(outputs, labels)

            loss.backward()
            optimizer.step()

            total_loss += loss.item()

        average_loss = total_loss / len(train_loader)

        print(
            f"{hospital_name} | "
            f"Epoch {epoch + 1}/{epochs} | "
            f"Loss: {average_loss:.4f}"
        )

    updated_parameters = {
        key: value.detach().clone()
        for key, value in model.state_dict().items()
    }

    return updated_parameters, len(train_loader.dataset)


def train_hospital_dp(
    hospital_name,
    global_parameters=None,
    epochs=3,
    learning_rate=0.001,
    noise_multiplier=1.0,
    max_grad_norm=1.0,
    delta=1e-5,
    privacy_engine=None,
):
    """
    Train a hospital's model using Differential Privacy.

    Opacus clips per-example gradients and adds noise.
    A persistent PrivacyEngine can be passed across rounds
    to track cumulative privacy expenditure.
    """

    # Load local hospital data
    train_loader, X_test, y_test = load_hospital_data(
        hospital_name
    )

    # Initialize model
    model = HeartDiseaseModel()

    if global_parameters is not None:
        model.load_state_dict(global_parameters)

    # Loss function and optimizer
    criterion = nn.BCEWithLogitsLoss()

    optimizer = optim.Adam(
        model.parameters(),
        lr=learning_rate,
    )

    # Reuse the supplied engine, or create one if absent
    if privacy_engine is None:
        privacy_engine = PrivacyEngine()

    # Prepare model, optimizer and data loader for DP training
    private_result = privacy_engine.make_private(
        module=model,
        optimizer=optimizer,
        data_loader=train_loader,
        noise_multiplier=noise_multiplier,
        max_grad_norm=max_grad_norm,
    )

    private_model = private_result[0]
    private_optimizer = private_result[1]
    private_loader = private_result[2]

    # Differentially private local training
    private_model.train()

    for epoch in range(epochs):
        total_loss = 0.0

        for features, labels in private_loader:
            private_optimizer.zero_grad()

            outputs = private_model(features)
            loss = criterion(outputs, labels)

            loss.backward()
            private_optimizer.step()

            total_loss += loss.item()

        average_loss = total_loss / len(private_loader)

        print(
            f"{hospital_name} | "
            f"DP Epoch {epoch + 1}/{epochs} | "
            f"Loss: {average_loss:.4f}"
        )

    # Calculate the privacy budget
    epsilon = privacy_engine.get_epsilon(delta=delta)

    # Extract updated model parameters
    updated_parameters = {
        key: value.detach().clone()
        for key, value in model.state_dict().items()
    }

    print(
        f"{hospital_name} | "
        f"Privacy Budget: epsilon={epsilon:.4f}, "
        f"delta={delta}"
    )

    return (
        updated_parameters,
        len(train_loader.dataset),
        epsilon,
        delta,
    )
