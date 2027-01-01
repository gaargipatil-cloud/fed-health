
from pathlib import Path

import pandas as pd
import streamlit as st


# --------------------------------------------------
# PAGE CONFIGURATION
# --------------------------------------------------

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "results"

st.set_page_config(
    page_title="MediFed | Federated Healthcare AI",
    page_icon="🏥",
    layout="wide",
    initial_sidebar_state="expanded",
)


# --------------------------------------------------
# LOAD EXPERIMENT DATA
# --------------------------------------------------

@st.cache_data
def load_data():
    local = pd.read_csv(RESULTS / "local_metrics.csv")
    local_nn = pd.read_csv(RESULTS / "local_nn_metrics.csv")
    comparison = pd.read_csv(
        RESULTS / "three_model_comparison_10rounds.csv"
    )
    privacy = pd.read_csv(
        RESULTS / "privacy_metrics_10rounds.csv"
    )

    return local, local_nn, comparison, privacy


try:
    local, local_nn, comparison, privacy = load_data()
except FileNotFoundError as error:
    st.error(f"Required experiment file not found: {error}")
    st.stop()


# --------------------------------------------------
# SIDEBAR
# --------------------------------------------------

st.sidebar.title("🏥 MediFed")
st.sidebar.caption("Federated Healthcare Intelligence")
st.sidebar.divider()

page = st.sidebar.radio(
    "NAVIGATION",
    [
        "Overview",
        "Model Performance",
        "Privacy Analysis",
        "Security & Communication",
    ],
)

st.sidebar.divider()
st.sidebar.caption("Research prototype | Synthetic data")


# --------------------------------------------------
# HEADER
# --------------------------------------------------

st.title("MediFed")
st.markdown(
    "### Privacy-aware Federated Learning for Healthcare"
)

st.caption(
    "A multi-hospital simulation demonstrating collaborative "
    "machine learning without pooling raw patient datasets."
)

st.divider()


# --------------------------------------------------
# OVERVIEW
# --------------------------------------------------

if page == "Overview":

    st.subheader("System Overview")

    col1, col2, col3, col4 = st.columns(4)

    with col1:
        st.metric("Participating Hospitals", "4")

    with col2:
        st.metric("Total Synthetic Patients", "3,700")

    with col3:
        st.metric("Federated Rounds", "10")

    with col4:
        st.metric("Model Parameters", "257")

    st.divider()

    st.subheader("Participating Hospitals")

    hospital_data = pd.DataFrame({
        "Hospital": ["Hospital A", "Hospital B",
                     "Hospital C", "Hospital D"],
        "Patients": [1000, 800, 1200, 700],
        "Training Samples": [800, 640, 960, 560],
        "Status": ["Completed", "Completed",
                   "Completed", "Completed"],
    })

    st.dataframe(
        hospital_data,
        use_container_width=True,
        hide_index=True,
    )

    st.subheader("Federated Learning Workflow")

    st.markdown("""
    1. **Local Training:** Each hospital trains its own model
       using its local synthetic patient data.
    2. **Model Updates:** Hospitals contribute model parameters
       rather than pooling their raw datasets.
    3. **Aggregation:** The coordinator combines updates using
       Federated Averaging (FedAvg).
    4. **Global Model:** The updated model is distributed for
       another training round.
    """)

    st.info(
        "This is a sequential simulation on one machine, "
        "not a deployment involving four real hospitals."
    )


# --------------------------------------------------
# MODEL PERFORMANCE
# --------------------------------------------------

elif page == "Model Performance":

    st.subheader("Global Model Performance")

    metrics = ["Accuracy", "Precision", "Recall", "F1-score"]

    chart_data = comparison.set_index("Model")[metrics] * 100

    st.bar_chart(chart_data)

    st.caption(
        "Comparison uses the 10-round experiment and the same "
        "740 test records."
    )

    st.subheader("Detailed Metrics")

    display_comparison = comparison.copy()

    for metric in metrics:
        display_comparison[metric] = (
            display_comparison[metric] * 100
        ).round(2)

    st.dataframe(
        display_comparison,
        use_container_width=True,
        hide_index=True,
    )

    st.divider()

    st.subheader("Hospital-wise Local Model Performance")

    hospital_chart = local_nn.set_index("hospital")[
        ["accuracy", "precision", "recall", "f1_score"]
    ] * 100

    st.bar_chart(hospital_chart)

    st.caption(
        "Local neural network performance across four hospitals."
    )


# --------------------------------------------------
# PRIVACY ANALYSIS
# --------------------------------------------------

elif page == "Privacy Analysis":

    st.subheader("Differential Privacy Analysis")

    st.write(
        "Privacy budgets are tracked independently for each "
        "hospital during the 10-round DP experiment."
    )

    latest_privacy = (
        privacy.sort_values("round")
        .groupby("hospital")
        .tail(1)
        .sort_values("hospital")
    )

    col1, col2 = st.columns(2)

    with col1:
        st.metric(
            "Maximum Epsilon",
            f"{latest_privacy['epsilon'].max():.3f}",
        )

    with col2:
        st.metric(
            "Delta",
            f"{latest_privacy['delta'].iloc[0]:.0e}",
        )

    st.subheader("Privacy Budget Across Rounds")

    privacy_chart = privacy.pivot(
        index="round",
        columns="hospital",
        values="epsilon",
    )

    st.line_chart(privacy_chart)

    st.subheader("Final Hospital Privacy Budgets")

    st.dataframe(
        latest_privacy[
            ["hospital", "epsilon", "delta",
             "noise_multiplier", "max_grad_norm"]
        ],
        use_container_width=True,
        hide_index=True,
    )

    st.warning(
        "Lower epsilon generally indicates a stronger formal "
        "privacy guarantee under the stated DP assumptions. "
        "These experiments used non-secure randomness, so they "
        "must not be presented as production-grade DP."
    )


# --------------------------------------------------
# SECURITY & COMMUNICATION
# --------------------------------------------------

elif page == "Security & Communication":

    st.subheader("Security Experiments")

    col1, col2 = st.columns(2)

    with col1:
        st.markdown("#### Secure Aggregation")
        st.success("Pairwise masking test: PASSED")
        st.write(
            "Masked updates cancelled correctly and reproduced "
            "ordinary FedAvg within floating-point tolerance."
        )

    with col2:
        st.markdown("#### Malicious Client Detection")
        st.success("Artificial update attack: DETECTED")
        st.write(
            "The artificially amplified Hospital C update was "
            "flagged and excluded during the simulation."
        )

    st.divider()

    st.subheader("Communication Overhead")

    model_size = 257 * 4
    rounds = 10
    hospitals = 4

    total_bytes = model_size * 2 * rounds * hospitals

    col1, col2, col3 = st.columns(3)

    with col1:
        st.metric("Model Size", f"{model_size:,} bytes")

    with col2:
        st.metric("Communication Rounds", rounds)

    with col3:
        st.metric(
            "Estimated Total Transfer",
            f"{total_bytes / 1024:.2f} KB",
        )

    st.caption(
        "Theoretical model-payload estimate. Excludes protocol "
        "headers, encryption, key exchange, retries and other "
        "network overhead. No actual network traffic was measured."
    )

    st.divider()

    st.subheader("Important Limitations")

    st.markdown("""
    - Secure aggregation is an educational pairwise-masking simulation.
    - Malicious-client detection uses a simple update-norm threshold.
    - Differential privacy experiments used non-secure randomness.
    - All patient records are synthetic.
    - The current federated implementation runs sequentially on one machine.
    """)


# --------------------------------------------------
# FOOTER
# --------------------------------------------------

st.divider()

st.caption(
    "MediFed | Academic Research Prototype | "
    "Not intended for clinical diagnosis"
)
