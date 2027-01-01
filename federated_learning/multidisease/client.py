
import copy

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from .model import DiseaseRiskModel


def train_client(
    X,
    y,
    global_parameters,
    local_epochs=3,
    batch_size=32,
    learning_rate=0.001,
    seed=42
):
    torch.manual_seed(seed)
    np.random.seed(seed)

    # Convert hospital data into PyTorch tensors
    X_tensor = torch.tensor(X, dtype=torch.float32)
    y_tensor = torch.tensor(y, dtype=torch.float32).view(-1, 1)

    dataset = TensorDataset(X_tensor, y_tensor)

    generator = torch.Generator()
    generator.manual_seed(seed)

    loader = DataLoader(
        dataset,
        batch_size=batch_size,
        shuffle=True,
        generator=generator
    )

    # Create the local model
    model = DiseaseRiskModel(input_features=X.shape[1])

    # Load global parameters received from the server
    if global_parameters is not None:
        model.load_state_dict(global_parameters)

    criterion = nn.BCEWithLogitsLoss()

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=learning_rate
    )

    model.train()
    total_loss = 0.0

    # Train using only this hospital's data
    for epoch in range(local_epochs):
        epoch_loss = 0.0

        for batch_X, batch_y in loader:
            optimizer.zero_grad()

            outputs = model(batch_X)
            loss = criterion(outputs, batch_y)

            loss.backward()
            optimizer.step()

            epoch_loss += loss.item() * len(batch_X)

        total_loss = epoch_loss / len(dataset)

    # Return a copy of the trained parameters
    updated_parameters = {
        key: value.detach().cpu().clone()
        for key, value in model.state_dict().items()
    }

    return {
        "parameters": updated_parameters,
        "num_samples": len(dataset),
        "training_loss": total_loss
    }
