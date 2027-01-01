# MediFed — Master Project Documentation

## 1. Project overview

MediFed is a hackathon prototype demonstrating privacy-oriented federated learning for multiple healthcare risk-assessment tasks.

The system contains:
- A React + Vite frontend dashboard.
- A FastAPI backend for model inference.
- Four synthetic disease datasets distributed across four simulated hospitals each.
- Federated-learning training and evaluation code.
- Experimental privacy, secure-aggregation and malicious-client demonstrations from the earlier heart-health prototype.

**Important:** This is an educational prototype. It is not a clinically validated medical system.

## 2. Current architecture

### Frontend
Location: `fed-health-ui/`

- React and Vite.
- Disease-specific input forms.
- Prediction requests sent to the FastAPI backend.
- Additional dashboard pages contain demonstration or simulated data.

### Backend
Location: `backend/`

- `main.py`: FastAPI application, CORS and API routes.
- `model_loader.py`: loads trained checkpoints, validates input and performs inference.

Available routes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend status |
| GET | `/health` | Health and loaded-model status |
| GET | `/diseases` | Available disease models |
| POST | `/predict` | Generate an experimental risk score |

### Federated learning
Location: `federated_learning/multidisease/`

Contains:
- Disease-specific configuration and preprocessing.
- Neural-network model and client training.
- FedAvg server implementation.
- FedProx experiments.
- Evaluation and diagnostic scripts.

## 3. Dataset

Location: `datasets/multidisease/`

Four synthetic datasets, each containing 1,000 records:

1. Cancer risk
2. Diabetes risk
3. Cardiovascular risk
4. Asthma control

Each dataset is divided among four simulated hospitals (A–D), with 250 records per hospital.

The datasets include non-IID class distributions and train, validation and test splits.

The labels are synthetic. Cardiovascular risk is not specifically a heart-attack prediction, and asthma control is not an asthma diagnosis.

Dataset documentation:
- `data_dictionary.csv`
- `hospital_class_summary.csv`
- `synthetic_disease_dataset_4000.pdf`

## 4. Selected multi-disease models

The backend loads four checkpoints from:

`results/multidisease/fedavg_1epoch_distinct_seeds/`

Training configuration:
- Algorithm: Federated Averaging (FedAvg)
- Hospitals: 4 per disease
- Communication rounds: 10
- Local epochs: 1
- Model: feed-forward neural network

Validation AUC:

| Disease | Validation AUC |
|---|---:|
| Cancer risk | 0.5499 |
| Diabetes risk | 0.6032 |
| Cardiovascular risk | 0.3636 |
| Asthma control | 0.5548 |

These results show that predictive performance is limited, especially for cardiovascular risk. They must not be presented as clinically reliable results.

The selected checkpoints and training CSVs are stored alongside the experiment.

## 5. Earlier heart-health FL experiments

The original prototype used four simulated hospitals and a heart-disease dataset.

### Standard FedAvg
- Accuracy: 73.51%
- Precision: 72.77%
- Recall: 75.14%
- F1: 73.94%

Majority-class baseline accuracy was 65.95%.

### Differential privacy experiment
- 10 communication rounds.
- Noise multiplier: 1.0.
- Maximum gradient norm: 1.0.
- Delta: 1e-5.
- Reported epsilon varied by hospital from approximately 6.53 to 8.83.
- Accuracy: 71.22%.

The experiment had limitations, including disabled secure RNG and centralized preprocessing. It is not production-grade differential privacy.

### Secure aggregation demonstration
Pairwise masking was implemented as an educational simulation. The numerical aggregation check differed from ordinary FedAvg by approximately 2.384e-7.

The implementation is not production-grade secure aggregation. In particular, the coordinator knows the shared secrets and dropout recovery is not implemented.

### Malicious-client demonstration
A simple update-norm threshold detected an artificially amplified client update.

The defense is experimental and can also reject legitimate updates. It is not a general robust-aggregation solution.

## 6. Running the project locally

### Requirements

Use Python 3.11 and Node.js/npm.

Create and activate a Python virtual environment from the project root:

```powershell
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn backend.main:app --reload
PS C:\Users\Pranav Bhosale\OneDrive\Desktop\MedLink> git --no-pager diff --cached --name-only | Select-String "\.env$"
PS C:\Users\Pranav Bhosale\OneDrive\Desktop\MedLink> @'
# MediFed — Master Project Documentation

## 1. Project overview

MediFed is a hackathon prototype demonstrating privacy-oriented federated learning for multiple healthcare risk-assessment tasks.

The system contains:
- A React + Vite frontend dashboard.
- A FastAPI backend for model inference.
- Four synthetic disease datasets distributed across four simulated hospitals each.
- Federated-learning training and evaluation code.
- Experimental privacy, secure-aggregation and malicious-client demonstrations from the earlier heart-health prototype.

**Important:** This is an educational prototype. It is not a clinically validated medical system.

## 2. Current architecture

### Frontend
Location: `fed-health-ui/`

- React and Vite.
- Disease-specific input forms.
- Prediction requests sent to the FastAPI backend.
- Additional dashboard pages contain demonstration or simulated data.

### Backend
Location: `backend/`

- `main.py`: FastAPI application, CORS and API routes.
- `model_loader.py`: loads trained checkpoints, validates input and performs inference.

Available routes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend status |
| GET | `/health` | Health and loaded-model status |
| GET | `/diseases` | Available disease models |
| POST | `/predict` | Generate an experimental risk score |

### Federated learning
Location: `federated_learning/multidisease/`

Contains:
- Disease-specific configuration and preprocessing.
- Neural-network model and client training.
- FedAvg server implementation.
- FedProx experiments.
- Evaluation and diagnostic scripts.

## 3. Dataset

Location: `datasets/multidisease/`

Four synthetic datasets, each containing 1,000 records:

1. Cancer risk
2. Diabetes risk
3. Cardiovascular risk
4. Asthma control

Each dataset is divided among four simulated hospitals (A–D), with 250 records per hospital.

The datasets include non-IID class distributions and train, validation and test splits.

The labels are synthetic. Cardiovascular risk is not specifically a heart-attack prediction, and asthma control is not an asthma diagnosis.

Dataset documentation:
- `data_dictionary.csv`
- `hospital_class_summary.csv`
- `synthetic_disease_dataset_4000.pdf`

## 4. Selected multi-disease models

The backend loads four checkpoints from:

`results/multidisease/fedavg_1epoch_distinct_seeds/`

Training configuration:
- Algorithm: Federated Averaging (FedAvg)
- Hospitals: 4 per disease
- Communication rounds: 10
- Local epochs: 1
- Model: feed-forward neural network

Validation AUC:

| Disease | Validation AUC |
|---|---:|
| Cancer risk | 0.5499 |
| Diabetes risk | 0.6032 |
| Cardiovascular risk | 0.3636 |
| Asthma control | 0.5548 |

These results show that predictive performance is limited, especially for cardiovascular risk. They must not be presented as clinically reliable results.

The selected checkpoints and training CSVs are stored alongside the experiment.

## 5. Earlier heart-health FL experiments

The original prototype used four simulated hospitals and a heart-disease dataset.

### Standard FedAvg
- Accuracy: 73.51%
- Precision: 72.77%
- Recall: 75.14%
- F1: 73.94%

Majority-class baseline accuracy was 65.95%.

### Differential privacy experiment
- 10 communication rounds.
- Noise multiplier: 1.0.
- Maximum gradient norm: 1.0.
- Delta: 1e-5.
- Reported epsilon varied by hospital from approximately 6.53 to 8.83.
- Accuracy: 71.22%.

The experiment had limitations, including disabled secure RNG and centralized preprocessing. It is not production-grade differential privacy.

### Secure aggregation demonstration
Pairwise masking was implemented as an educational simulation. The numerical aggregation check differed from ordinary FedAvg by approximately 2.384e-7.

The implementation is not production-grade secure aggregation. In particular, the coordinator knows the shared secrets and dropout recovery is not implemented.

### Malicious-client demonstration
A simple update-norm threshold detected an artificially amplified client update.

The defense is experimental and can also reject legitimate updates. It is not a general robust-aggregation solution.

## 6. Running the project locally

### Requirements

Use Python 3.11 and Node.js/npm.

Create and activate a Python virtual environment from the project root:

```powershell
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn backend.main:app --reload
>> ```

### Frontend

Open a second terminal:

```powershell
cd fed-health-ui
npm.cmd ci
```

Create `fed-health-ui/.env` locally with:

```env
VITE_MODE=hybrid
VITE_API_URL=http://localhost:8000
```

Then start the frontend:

```powershell
npm.cmd run dev
```

Frontend address: `http://localhost:5173`

Keep both servers running while using the application.

The `.env` file is intentionally excluded from Git.

## 7. Frontend integration status

The Clinician prediction page is connected to the real FastAPI `/predict` endpoint for all four disease models.

All four prediction flows were tested successfully through the UI.

Other dashboard pages contain simulated demonstration data. Their metrics must not be presented as measured results from the selected multi-disease models.

The production frontend build completed successfully. Vite reported a non-blocking large JavaScript bundle warning.

## 8. Important limitations

- All four multi-disease datasets are synthetic.
- Hospitals are simulated.
- Predictive performance is weak for some tasks.
- Prediction scores are not calibrated clinical probabilities.
- No clinical validation has been performed.
- Privacy and secure-aggregation demonstrations are not production-grade.
- No production authentication, HTTPS deployment or hospital-network security is implemented.
- Several dashboard statistics are simulated.

Do not use MediFed to make medical decisions.

## 9. Current project status

Completed:
- Multi-disease dataset preparation.
- FedAvg experiments and model selection.
- Four trained model checkpoints.
- FastAPI inference backend.
- Frontend integration for all four predictions.
- CORS configuration.
- Successful UI prediction tests.
- Dashboard review.
- Successful frontend production build.
- Git staging of selected implementation and supporting files.

Remaining:
- Final review and local Git commit.
- Push to shared GitHub repository only after explicit approval.
- Deployment, if required by the hackathon.

Last updated: 1 January 2027.
```
