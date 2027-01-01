# MediFed

A federated learning prototype for privacy-preserving, multi-disease risk assessment.

## Diseases
- Cancer risk
- Diabetes risk
- Cardiovascular risk
- Asthma control

## Architecture
- React + Vite frontend
- FastAPI backend
- PyTorch federated learning
- Four simulated hospitals per disease

## Run locally

Backend: `python -m pip install -r requirements.txt` and `python -m uvicorn backend.main:app --reload`.

Frontend: run `cd fed-health-ui`, `npm.cmd ci`, and `npm.cmd run dev`.

## Documentation
See [MEDIFED_MASTER.md](MEDIFED_MASTER.md).

## Disclaimer
This is an educational prototype using synthetic data. Outputs are experimental scores, not medical diagnoses or clinically validated probabilities.
