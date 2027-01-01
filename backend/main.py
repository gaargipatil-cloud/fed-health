from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict

from backend.model_loader import load_models, predict


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.loaded_models = load_models()
    yield


app = FastAPI(
    title="MediFed API",
    description=(
        "Experimental multi-disease risk scoring "
        "using federated learning models."
    ),
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    disease: str
    features: dict


@app.get("/")
def home():
    return {
        "project": "MediFed",
        "status": "running",
        "message": "MediFed API is operational."
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "loaded_models": app.state.loaded_models
    }


@app.get("/diseases")
def diseases():
    return {
        "available_diseases": app.state.loaded_models
    }


@app.post("/predict")
def make_prediction(request: PredictionRequest):
    try:
        result = predict(
            request.disease,
            request.features.copy()
        )
        return result

    except (ValueError, RuntimeError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
