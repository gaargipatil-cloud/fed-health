
import torch
from sklearn.metrics import roc_auc_score

from .config import DISEASE_CONFIG, HOSPITALS
from .data import load_disease_data
from .model import DiseaseRiskModel


RESULTS = "results/multidisease/fedavg_1epoch_distinct_seeds"


def evaluate_auc(model, X, y):
    with torch.no_grad():
        logits = model(torch.tensor(X, dtype=torch.float32))
        scores = torch.sigmoid(logits).numpy().flatten()

    if len(set(y)) < 2:
        return None

    return roc_auc_score(y, scores)


for disease in DISEASE_CONFIG:

    print("\n" + "=" * 65)
    print("DISEASE:", disease)
    print("=" * 65)

    clients = load_disease_data(disease)

    checkpoint = torch.load(
        f"{RESULTS}/{disease}_global_model.pth",
        map_location="cpu"
    )

    model = DiseaseRiskModel(checkpoint["input_features"])
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    for hospital in HOSPITALS:

        print(f"\n{hospital}")

        for split in ["train", "val"]:

            data = clients[hospital][split]
            y = data["y"]

            positives = int(y.sum())
            negatives = len(y) - positives

            auc = evaluate_auc(model, data["X"], y)

            print(
                f"  {split.upper()}: "
                f"positive={positives}, "
                f"negative={negatives}, "
                f"AUC={round(auc, 4) if auc is not None else 'N/A'}"
            )

print("\nHOSPITAL-LEVEL DIAGNOSTICS COMPLETED")
