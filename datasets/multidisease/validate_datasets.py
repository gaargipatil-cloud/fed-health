import pandas as pd
from pathlib import Path

BASE = Path("datasets/multidisease/hospital_non_iid")
DISEASES = [
    "cancer_risk",
    "diabetes_risk",
    "cardiovascular_risk",
    "asthma_control"
]

for disease in DISEASES:
    print("\n" + "=" * 65)
    print("DISEASE:", disease)
    print("=" * 65)

    for hospital in ["A", "B", "C", "D"]:
        path = BASE / disease / f"{disease}_Hospital_{hospital}.csv"
        df = pd.read_csv(path)

        print(f"\nHospital {hospital}")
        print("Rows:", len(df))
        print("Columns:", list(df.columns))
        print("Missing values:", df.isnull().sum().sum())

        if "target" in df.columns:
            print("Target distribution:")
            print(df["target"].value_counts().to_dict())

        if "patient_id" in df.columns:
            print("Duplicate patient IDs:", df["patient_id"].duplicated().sum())

print("\nDATA VALIDATION SCAN COMPLETED")
