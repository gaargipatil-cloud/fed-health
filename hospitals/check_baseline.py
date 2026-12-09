
from pathlib import Path
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "datasets"

print("\nMEDLINK - MAJORITY CLASS BASELINE")
print("=" * 55)

for path in sorted(DATA_DIR.glob("hospital_*/patients.csv")):

    data = pd.read_csv(path)

    X = data.drop(columns=["heart_disease"])
    y = data["heart_disease"]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    # Find the most common class in training data
    majority_class = y_train.mode().iloc[0]

    # Predict that class for every test record
    predictions = [majority_class] * len(y_test)

    baseline = accuracy_score(y_test, predictions)

    print(
        f"{path.parent.name}: "
        f"Majority baseline = {baseline:.2%}"
    )

print("\nBaseline evaluation completed.")
