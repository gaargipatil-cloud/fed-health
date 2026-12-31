
DISEASE_CONFIG = {
    "cancer_risk": {
        "numeric": {
            "age_years": (0, 100),
            "family_history": (0, 1),
            "tobacco_exposure": (0, 1),
            "weight_change": (0, 1),
            "fatigue": (0, 1),
        },
        "categorical": {
            "sex": ["F", "M"],
            "screening_status": ["Not-recorded", "Overdue", "Up-to-date"],
            "activity_level": ["High", "Low", "Medium"],
        },
    },
    "diabetes_risk": {
        "numeric": {
            "age_years": (0, 100),
            "glucose_mg_dl": (0, 250),
            "hba1c_pct": (0, 15),
            "bmi_kg_m2": (0, 60),
            "family_history": (0, 1),
            "systolic_bp_mmhg": (0, 250),
        },
        "categorical": {
            "sex": ["F", "M"],
            "activity_level": ["High", "Low", "Medium"],
        },
    },
    "cardiovascular_risk": {
        "numeric": {
            "age_years": (0, 100),
            "systolic_bp_mmhg": (0, 250),
            "cholesterol_mg_dl": (0, 400),
            "hdl_mg_dl": (0, 150),
            "smoking": (0, 1),
            "diabetes_history": (0, 1),
            "family_history": (0, 1),
        },
        "categorical": {
            "sex": ["F", "M"],
            "activity_level": ["High", "Low", "Medium"],
        },
    },
    "asthma_control": {
        "numeric": {
            "age_years": (0, 100),
            "peak_flow_l_min": (0, 800),
            "night_symptoms_per_week": (0, 7),
            "wheeze": (0, 1),
            "breathlessness": (0, 1),
            "family_history": (0, 1),
        },
        "categorical": {
            "sex": ["F", "M"],
            "trigger_exposure": ["High", "Low", "Moderate"],
            "activity_level": ["High", "Low", "Medium"],
        },
    },
}

HOSPITALS = ["Hospital_A", "Hospital_B", "Hospital_C", "Hospital_D"]

RANDOM_SEED = 42
