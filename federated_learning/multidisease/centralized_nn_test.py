
import torch
import numpy as np

from torch.utils.data import TensorDataset, DataLoader
from sklearn.metrics import roc_auc_score

from .config import DISEASE_CONFIG
from .data import load_disease_data, combine_hospital_data
from .model import DiseaseRiskModel


RESULTS = "results/multidisease"

torch.manual_seed(42)
np.random.seed(42)

for disease in DISEASE_CONFIG:

    print("\n" + "=" * 65)
    print("DISEASE:", disease)
    print("=" * 65)

    clients = load_disease_data(disease)

    X_train, y_train = combine_hospital_data(clients, "train")
    X_val, y_val = combine_hospital_data(clients, "val")

    X_train_tensor = torch.tensor(X_train, dtype=torch.float32)
    y_train_tensor = torch.tensor(
        y_train.reshape(-1, 1), dtype=torch.float32
    )

    X_val_tensor = torch.tensor(X_val, dtype=torch.float32)

    dataset = TensorDataset(X_train_tensor, y_train_tensor)

    loader = DataLoader(
        dataset,
        batch_size=32,
        shuffle=True
    )

    model = DiseaseRiskModel(X_train.shape[1])

    criterion = torch.nn.BCEWithLogitsLoss()

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=0.001
    )

    # Train centrally for 100 epochs
    for epoch in range(100):

        model.train()
        total_loss = 0

        for X_batch, y_batch in loader:

            optimizer.zero_grad()

            logits = model(X_batch)
            loss = criterion(logits, y_batch)

            loss.backward()
            optimizer.step()

            total_loss += loss.item()

        if (epoch + 1) % 20 == 0:
            print(
                f"Epoch {epoch + 1}/100 "
                f"Loss: {total_loss / len(loader):.4f}"
            )

    model.eval()

    with torch.no_grad():

        train_scores = torch.sigmoid(
            model(X_train_tensor)
        ).numpy().flatten()

        val_scores = torch.sigmoid(
            model(X_val_tensor)
        ).numpy().flatten()

    print("\nCENTRALIZED NEURAL NETWORK RESULTS")

    print(
        "Train ROC-AUC:",
        round(roc_auc_score(y_train, train_scores), 4)
    )

    print(
        "Validation ROC-AUC:",
        round(roc_auc_score(y_val, val_scores), 4)
    )

print("\nCENTRALIZED NN EXPERIMENT COMPLETED")
