import pandas as pd
from pathlib import Path

BASE = Path("datasets/multidisease")

print("\n========== DATA DICTIONARY ==========")
dictionary = pd.read_csv(BASE / "data_dictionary.csv")
print(dictionary.to_string(index=False))

diseases = [
    "cancer_risk",
    "diabetes_risk",
    "cardiovascular_risk",
    "asthma_control"
]

for disease in diseases:
    print(f"\n========== {disease.upper()} ==========")

    path = BASE / "hospital_non_iid" / disease / f"{disease}_Hospital_A.csv"
    df = pd.read_csv(path)

    for col in df.columns:
        if col not in ["patient_id", "hospital_id", "target"]:
            print(f"{col}: {df[col].dtype}, unique values = {df[col].nunique()}")
            if df[col].nunique() <= 12:
                print("   ", sorted(df[col].dropna().unique().tolist()))

    split_path = BASE / "splits" / disease / f"{disease}_all_hospitals_splits.csv"
    splits = pd.read_csv(split_path)

    print("\nSplit columns:", list(splits.columns))
    print("Split sizes:", splits.shape)
    print("Split distribution:")
    for col in splits.columns:
        if "split" in col.lower():
            print(splits[col].value_counts().to_dict())

print("\nINSPECTION COMPLETED")
