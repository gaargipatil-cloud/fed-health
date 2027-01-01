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

    split_path = BASE / "splits" / disease / f"{disease}_all_hospitals_splits.csv"
    all_data = pd.read_csv(split_path)

    print("Total records:", len(all_data))
    print("Unique patient IDs:", all_data["patient_id"].nunique())

    for hospital in ["A", "B", "C", "D"]:
        hospital_name = f"Hospital_{hospital}"

        actual_path = (
            BASE / "hospital_non_iid" / disease /
            f"{disease}_{hospital_name}.csv"
        )

        actual = pd.read_csv(actual_path)
        expected = all_data[
            all_data["hospital_id"] == hospital_name
        ].drop(columns=["split"])

        actual = actual.sort_values("patient_id").reset_index(drop=True)
        expected = expected.sort_values("patient_id").reset_index(drop=True)

        matches = actual.equals(expected)

        print(f"\n{hospital_name}")
        print("Hospital records:", len(actual))
        print("Split records:", len(expected))
        print("Exact data match:", matches)
        print("Split distribution:",
              all_data[all_data["hospital_id"] == hospital_name]["split"]
              .value_counts().to_dict())

    print("\nOverall split distribution:")
    print(all_data["split"].value_counts().to_dict())

print("\nPARTITION VERIFICATION COMPLETED")
