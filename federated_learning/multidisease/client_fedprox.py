
import copy

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

from .model import DiseaseRiskModel


def train_client_fedprox(
    X,
    y,
    global_parameters,
    local_epochs=3,
    batch_size=32,
    learning_rate=0.001,
    mu=0.01,
    seed=42
):
    torch.manual_seed(seed)
    np.random.seed(seed)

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

    model = DiseaseRiskModel(input_features=X.shape[1])

    model.load_state_dict(global_parameters)

    # Preserve the original global parameters.
    global_reference = {
        key: value.detach().clone()
        for key, value in global_parameters.items()
    }

    criterion = nn.BCEWithLogitsLoss()

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=learning_rate
    )

    model.train()

    for epoch in range(local_epochs):

        epoch_loss = 0.0

        for batch_X, batch_y in loader:

            optimizer.zero_grad()

            outputs = model(batch_X)

            # Ordinary classification loss
            classification_loss = criterion(
                outputs,
                batch_y
            )

            # FedProx proximal penalty
            proximal_term = torch.tensor(0.0)

            for name, parameter in model.named_parameters():

                proximal_term += torch.sum(
                    (parameter - global_reference[name]) ** 2
                )

            loss = classification_loss + (mu / 2) * proximal_term

            loss.backward()
            optimizer.step()

            epoch_loss += classification_loss.item() * len(batch_X)

        total_loss = epoch_loss / len(dataset)

    updated_parameters = {
        key: value.detach().cpu().clone()
        for key, value in model.state_dict().items()
    }

    return {
        "parameters": updated_parameters,
        "num_samples": len(dataset),
        "training_loss": total_loss
    }
