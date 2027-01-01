import pandas as pd
from pathlib import Path

BASE = Path("datasets/multidisease")
DISEASES = [
    "cancer_risk",
    "diabetes_risk",
    "cardiovascular_risk",
    "asthma_control"
]

for disease in DISEASES:
    print("\n" + "=" * 65)
    print(disease.upper())
    print("=" * 65)

    path = BASE / "splits" / disease / f"{disease}_all_hospitals_splits.csv"
    df = pd.read_csv(path)
    train = df[df["split"] == "train"]

    features = [
        c for c in train.columns
        if c not in ["patient_id", "hospital_id", "split", "target"]
    ]

    print("\nTRAINING FEATURE RANGES:")

    for col in features:
        if pd.api.types.is_numeric_dtype(train[col]):
            print(f"{col}: min={train[col].min()}, max={train[col].max()}")
        else:
            print(f"{col}: categories={sorted(train[col].unique().tolist())}")

    print("\nTARGET DISTRIBUTION:")
    print(train["target"].value_counts().to_dict())

print("\nPREPROCESSING INSPECTION COMPLETED")
