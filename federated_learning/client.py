
import torch
import torch.nn as nn
import torch.optim as optim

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

    The hospital receives global model parameters,
    trains using its own dataset, and returns updated
    parameters without sharing raw patient records.
    """

    # Load this hospital's local data
    train_loader, X_test, y_test = load_hospital_data(
        hospital_name
    )

    # Initialize the shared model architecture
    model = HeartDiseaseModel()

    # Load global parameters if provided
    if global_parameters is not None:
        model.load_state_dict(global_parameters)

    # Define loss and optimizer
    criterion = nn.BCEWithLogitsLoss()

    optimizer = optim.Adam(
        model.parameters(),
        lr=learning_rate,
    )

    # Local training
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

    # Return updated model parameters
    updated_parameters = {
        key: value.detach().clone()
        for key, value in model.state_dict().items()
    }

    return updated_parameters, len(train_loader.dataset)
