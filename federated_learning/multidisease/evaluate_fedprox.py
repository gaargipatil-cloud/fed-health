
import torch
import numpy as np
import pandas as pd

from sklearn.metrics import roc_auc_score

from .config import DISEASE_CONFIG, HOSPITALS
from .data import load_disease_data, combine_hospital_data
from .model import DiseaseRiskModel


RESULTS = "results/multidisease/fedprox_mu_0_1"


def calculate_auc(y_true, probabilities):
    if len(np.unique(y_true)) < 2:
        return float("nan")

    return roc_auc_score(y_true, probabilities)


all_results = []

for disease in DISEASE_CONFIG:

    print("\n" + "=" * 65)
    print("FEDPROX EVALUATION:", disease)
    print("=" * 65)

    clients = load_disease_data(disease)

    checkpoint = torch.load(
        f"{RESULTS}/{disease}_global_model.pth",
        map_location="cpu"
    )

    model = DiseaseRiskModel(checkpoint["input_features"])
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    # Combined validation evaluation
    X_val, y_val = combine_hospital_data(clients, "val")

    with torch.no_grad():
        logits = model(
            torch.tensor(X_val, dtype=torch.float32)
        )

        probabilities = torch.sigmoid(logits).numpy().flatten()

    combined_auc = calculate_auc(y_val, probabilities)

    print("\nCOMBINED VALIDATION")
    print("ROC-AUC:", round(combined_auc, 4))

    all_results.append({
        "disease": disease,
        "hospital": "Combined",
        "validation_auc": combined_auc
    })

    # Individual hospital validation evaluation
    print("\nHOSPITAL VALIDATION RESULTS")

    for hospital in HOSPITALS:

        local_data = clients[hospital]["val"]

        X = local_data["X"]
        y = local_data["y"]

        with torch.no_grad():
            logits = model(
                torch.tensor(X, dtype=torch.float32)
            )

            scores = torch.sigmoid(logits).numpy().flatten()

        auc = calculate_auc(y, scores)

        print(
            f"{hospital}: "
            f"ROC-AUC={auc:.4f}"
        )

        all_results.append({
            "disease": disease,
            "hospital": hospital,
            "validation_auc": auc
        })


results_df = pd.DataFrame(all_results)

results_df.to_csv(
    f"{RESULTS}/validation_metrics.csv",
    index=False
)

print("\n" + "=" * 65)
print("FEDPROX EVALUATION COMPLETED")
print("=" * 65)

print("\nCOMBINED RESULTS")
print(
    results_df[
        results_df["hospital"] == "Combined"
    ].to_string(index=False)
)

print("\nSaved: validation_metrics.csv")
