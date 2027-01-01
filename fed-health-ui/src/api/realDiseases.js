const REAL_DISEASES = [
  {
    id: 'cancer_risk',
    name: 'Cancer Risk',
    features: [
      { key: 'age_years', label: 'Age', min: 0, max: 100, default: 45 },
      { key: 'family_history', label: 'Family history', min: 0, max: 1, default: 1 },
      { key: 'tobacco_exposure', label: 'Tobacco exposure', min: 0, max: 1, default: 0 },
      { key: 'weight_change', label: 'Unexplained weight change', min: 0, max: 1, default: 0 },
      { key: 'fatigue', label: 'Fatigue', min: 0, max: 1, default: 1 },
      { key: 'sex', label: 'Sex', type: 'select', options: ['F', 'M'], default: 'F' },
      { key: 'screening_status', label: 'Screening status', type: 'select', options: ['Not-recorded', 'Overdue', 'Up-to-date'], default: 'Overdue' },
      { key: 'activity_level', label: 'Activity level', type: 'select', options: ['High', 'Low', 'Medium'], default: 'Medium' },
    ],
  },
  {
    id: 'diabetes_risk',
    name: 'Diabetes Risk',
    features: [
      { key: 'age_years', label: 'Age', min: 0, max: 100, default: 45 },
      { key: 'glucose_mg_dl', label: 'Glucose', unit: 'mg/dL', min: 0, max: 250, default: 120, step: 0.1 },
      { key: 'hba1c_pct', label: 'HbA1c', unit: '%', min: 0, max: 15, default: 6, step: 0.1 },
      { key: 'bmi_kg_m2', label: 'BMI', unit: 'kg/m�', min: 0, max: 60, default: 26, step: 0.1 },
      { key: 'family_history', label: 'Family history', min: 0, max: 1, default: 1 },
      { key: 'systolic_bp_mmhg', label: 'Systolic blood pressure', unit: 'mmHg', min: 0, max: 250, default: 125 },
      { key: 'sex', label: 'Sex', type: 'select', options: ['F', 'M'], default: 'M' },
      { key: 'activity_level', label: 'Activity level', type: 'select', options: ['High', 'Low', 'Medium'], default: 'Medium' },
    ],
  },
  {
    id: 'cardiovascular_risk',
    name: 'Cardiovascular Risk',
    features: [
      { key: 'age_years', label: 'Age', min: 0, max: 100, default: 55 },
      { key: 'systolic_bp_mmhg', label: 'Systolic blood pressure', unit: 'mmHg', min: 0, max: 250, default: 140 },
      { key: 'cholesterol_mg_dl', label: 'Cholesterol', unit: 'mg/dL', min: 0, max: 400, default: 220 },
      { key: 'hdl_mg_dl', label: 'HDL cholesterol', unit: 'mg/dL', min: 0, max: 150, default: 45 },
      { key: 'smoking', label: 'Smoking', min: 0, max: 1, default: 1 },
      { key: 'diabetes_history', label: 'Diabetes history', min: 0, max: 1, default: 0 },
      { key: 'family_history', label: 'Family history', min: 0, max: 1, default: 1 },
      { key: 'sex', label: 'Sex', type: 'select', options: ['F', 'M'], default: 'M' },
      { key: 'activity_level', label: 'Activity level', type: 'select', options: ['High', 'Low', 'Medium'], default: 'Low' },
    ],
  },
  {
    id: 'asthma_control',
    name: 'Asthma Control',
    features: [
      { key: 'age_years', label: 'Age', min: 0, max: 100, default: 25 },
      { key: 'peak_flow_l_min', label: 'Peak flow', unit: 'L/min', min: 0, max: 800, default: 400 },
      { key: 'night_symptoms_per_week', label: 'Night symptoms per week', min: 0, max: 7, default: 2 },
      { key: 'wheeze', label: 'Wheezing', min: 0, max: 1, default: 1 },
      { key: 'breathlessness', label: 'Breathlessness', min: 0, max: 1, default: 0 },
      { key: 'family_history', label: 'Family history', min: 0, max: 1, default: 1 },
      { key: 'sex', label: 'Sex', type: 'select', options: ['F', 'M'], default: 'F' },
      { key: 'trigger_exposure', label: 'Trigger exposure', type: 'select', options: ['High', 'Low', 'Moderate'], default: 'Moderate' },
      { key: 'activity_level', label: 'Activity level', type: 'select', options: ['High', 'Low', 'Medium'], default: 'Medium' },
    ],
  },
]

export default REAL_DISEASES
