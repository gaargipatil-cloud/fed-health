
import torch
import numpy as np

from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

from .config import DISEASE_CONFIG
from .data import load_disease_data, combine_hospital_data
from .model import DiseaseRiskModel


RESULTS = "results/multidisease/fedavg_1epoch"

def safe_auc(y, scores):
    return roc_auc_score(y, scores)


for disease in DISEASE_CONFIG:

    print("\n" + "=" * 65)
    print("DISEASE:", disease)
    print("=" * 65)

    clients = load_disease_data(disease)

    X_train, y_train = combine_hospital_data(clients, "train")
    X_val, y_val = combine_hospital_data(clients, "val")

    # 1. Centralized logistic regression diagnostic
    baseline = LogisticRegression(
        class_weight="balanced",
        max_iter=2000,
        random_state=42
    )

    baseline.fit(X_train, y_train)

    baseline_train_scores = baseline.predict_proba(X_train)[:, 1]
    baseline_val_scores = baseline.predict_proba(X_val)[:, 1]

    # 2. Existing federated model
    checkpoint = torch.load(
        f"{RESULTS}/{disease}_global_model.pth",
        map_location="cpu"
    )

    model = DiseaseRiskModel(checkpoint["input_features"])
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    with torch.no_grad():
        train_logits = model(
            torch.tensor(X_train, dtype=torch.float32)
        )
        val_logits = model(
            torch.tensor(X_val, dtype=torch.float32)
        )

        fed_train_scores = torch.sigmoid(train_logits).numpy().flatten()
        fed_val_scores = torch.sigmoid(val_logits).numpy().flatten()

    print("\nROC-AUC COMPARISON")
    print(
        "Logistic Regression - Train:",
        round(safe_auc(y_train, baseline_train_scores), 4)
    )
    print(
        "Logistic Regression - Validation:",
        round(safe_auc(y_val, baseline_val_scores), 4)
    )
    print(
        "FedAvg - Train:",
        round(safe_auc(y_train, fed_train_scores), 4)
    )
    print(
        "FedAvg - Validation:",
        round(safe_auc(y_val, fed_val_scores), 4)
    )

    print("\nFEDAVG SCORE DIRECTION CHECK")
    print(
        "Normal validation AUC:",
        round(safe_auc(y_val, fed_val_scores), 4)
    )
    print(
        "Reversed validation AUC:",
        round(safe_auc(y_val, 1 - fed_val_scores), 4)
    )

print("\nLEARNING DIAGNOSTICS COMPLETED")
