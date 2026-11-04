from flask import Flask, request, jsonify,session
from auth import auth_bp, get_current_user
from patrol import recommend_patrols
from community import community_bp
import pandas as pd
import os
from flask_cors import CORS
from db import get_connection
from model_loader import (
    load_lstm_model,
    load_gcn_model,
    load_hawkes_dataset,
    load_graph
)
from prediction import CrimePredictor
from sklearn.neighbors import KernelDensity
import numpy as np
import json
# from smart_city_hotspots import (
#     get_smart_city_hotspots,
#     get_smart_city_summary
# )
from functools import lru_cache
app = Flask(__name__)
app.config["SECRET_KEY"] = "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET"
CITIZEN_REPORT_THRESHOLD = 5
CORS(
    app,
    supports_credentials=True,
    origins=["http://localhost:5173"]
)

app.register_blueprint(auth_bp)
app.register_blueprint(community_bp)

# ==========================================================
# PATHS
# ==========================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_PATH = os.path.join(BASE_DIR, "datasets")
DATA_ROOT = os.path.join(os.path.dirname(BASE_DIR), "data")
METADATA_PATH = os.path.join(os.path.dirname(BASE_DIR), "metadata")


# ==========================================================
# LOAD STATION INFORMATION
# ==========================================================

def load_station_data():

    fir_counts = pd.read_csv(
        os.path.join(DATA_ROOT, "Police_Station_Counts.csv")
    )

    station_master = pd.read_csv(
        os.path.join(
            METADATA_PATH,
            "correct_policestation_coords.csv"
        )
    )

    return pd.merge(
        fir_counts,
        station_master,
        on="UnitName"
    )


station_df = load_station_data()

#LOAD GRID LOCATIONS
# ------------------------------------------------------
# LOAD GRID LOCATIONS
# ------------------------------------------------------

grid_locations = pd.read_csv(
    os.path.join(DATASET_PATH, "corrected_grid_coords.csv")
)

grid_locations["Grid_ID"] = (
    grid_locations["Grid_ID"]
    .astype(str)
    .str.strip()
)

# ==========================================================
# LOAD GRID MAP
# ==========================================================

grid_map = pd.read_csv(
    os.path.join(
        DATASET_PATH,
        "Grid_to_Location_Map.csv"
    )
)

grid_map["Grid_ID"] = (
    grid_map["Grid_ID"]
    .astype(str)
    .str.strip()
)

grid_coordinates = pd.read_csv(
    os.path.join(
        DATASET_PATH,
        "corrected_grid_coords.csv"
    )
)

grid_coordinates["Grid_ID"] = (
    grid_coordinates["Grid_ID"]
    .astype(str)
    .str.strip()
)

# ==========================================================
# LOAD GCN DATA
# ==========================================================

gcn_nodes = pd.read_csv(
    os.path.join(DATASET_PATH, "GCN_Node_Features.csv")
)

gcn_edges = pd.read_csv(
    os.path.join(DATASET_PATH, "GCN_Edges.csv")
)

gcn_nodes["Grid_ID"] = (
    gcn_nodes["Grid_ID"]
    .astype(str)
    .str.strip()
)

gcn_edges["Source"] = (
    gcn_edges["Source"]
    .astype(str)
    .str.strip()
)

gcn_edges["Target"] = (
    gcn_edges["Target"]
    .astype(str)
    .str.strip()
)
# ==========================================================
# LOAD WEEKLY HISTORY
# ==========================================================

history_full = pd.read_csv(
    os.path.join(
        DATA_ROOT,
        "Weekly_Risk_Dataset.csv"
    )
)

print(history_full.columns.tolist())

history_full["Grid_ID"] = (
    history_full["Grid_ID"]
    .astype(str)
    .str.strip()
)

MAX_CRIME_VAL = float(
    history_full["Crime_Count"].max()
)

# ==========================================================
# LOAD MODELS
# ==========================================================

hawkes_df = load_hawkes_dataset()
print(hawkes_df.columns.tolist())

predictor = CrimePredictor(
    load_lstm_model(),
    load_gcn_model(),
    load_hawkes_dataset(),
    *load_graph()
)

# =====================================================
# Prediction Cache
# =====================================================

prediction_cache = None
# ==========================================================
# COMMON PREDICTION FUNCTION
# ==========================================================

def predict_single_grid(grid_id, demo_mode=False):

    grid_id = str(grid_id).strip()

    # ------------------------------------------------------
    # LAST FOUR WEEKS
    # ------------------------------------------------------

    if demo_mode:

        last_four_weeks = [
            0.2,
            0.4,
            0.7,
            0.9
        ]

    else:

        grid_history = (

            history_full[
                history_full["Grid_ID"] == grid_id
            ]

            .sort_values(
                ["Year", "Week"]
            )

            .tail(4)

        )

        raw_counts = (
            grid_history["Crime_Count"]
            .tolist()
        )

        last_four_weeks = [

            float(x) / MAX_CRIME_VAL

            for x in raw_counts

        ]

        while len(last_four_weeks) < 4:

            last_four_weeks.insert(
                0,
                0.0
            )

    # ------------------------------------------------------
    # MODEL PREDICTIONS
    # ------------------------------------------------------

    lstm_prediction = predictor.predict_lstm(
        last_four_weeks
    )

    gcn_prediction = predictor.predict_gcn(
        grid_id
    )

    hawkes_prediction = predictor.get_hawkes_score(
        grid_id
    )

    final_prediction = predictor.get_final_risk(
        grid_id,
        last_four_weeks
    )
        # ------------------------------------------------------
    # LOCATION INFORMATION
    # ------------------------------------------------------

    loc_row = grid_map[
        grid_map["Grid_ID"] == grid_id
    ]

    if loc_row.empty:

        station_name = "Unknown"
        area_name = "Unknown"
        lat = 0.0
        lng = 0.0

    else:

     station_name = loc_row.iloc[0]["UnitName"]
     area_name = loc_row.iloc[0]["Village_Area_Name"]

    # Default to police station coordinates
     s_info = station_df[
        station_df["UnitName"] == station_name
     ]

     if s_info.empty:
        lat = 0.0
        lng = 0.0
     else:
        lat = float(s_info.iloc[0]["Average_Latitude"])
        lng = float(s_info.iloc[0]["Average_Longitude"])

    # Try to use grid coordinates if they are valid
     coord_row = grid_locations[
        grid_locations["Grid_ID"] == grid_id
     ]

     if not coord_row.empty:

        temp_lat = float(coord_row.iloc[0]["Latitude"])
        temp_lng = float(coord_row.iloc[0]["Longitude"])

        # Accept only Bengaluru coordinates
        if (
            12.7 <= temp_lat <= 13.2 and
            77.3 <= temp_lng <= 77.9
        ):
            lat = temp_lat
            lng = temp_lng
    # ------------------------------------------------------
    # RETURN RESULT
    # ------------------------------------------------------

    return {

        "grid_id": grid_id,

        "police_station": station_name,

        "area_name": area_name,

        "coordinates": {

            "lat": lat,
            "lng": lng

        },

        "risk_level": int(final_prediction),

        "details": {

            "lstm": int(lstm_prediction),

            "gcn": int(gcn_prediction),

            "hawkes": float(hawkes_prediction)

        }

    }

def generate_prediction_cache():
    """
    Generates predictions for all grids only once and
    stores them in memory.

    Subsequent calls return the cached predictions.
    """

    global prediction_cache

    # Return cached results if already generated
    if prediction_cache is not None:
        print("Using cached predictions.")
        return prediction_cache

    print("\n========================================")
    print("Generating prediction cache...")
    print("========================================")

    results = []

    unique_grids = grid_map["Grid_ID"].dropna().unique()

    total = len(unique_grids)

    print(f"Total grids: {total}")

    for i, grid_id in enumerate(unique_grids):

        print(f"Processing {i + 1}/{total} : {grid_id}")

        prediction = predict_single_grid(grid_id)

        results.append(prediction)

    prediction_cache = results

    print("========================================")
    print(f"Prediction cache generated successfully.")
    print(f"Cached {len(results)} predictions.")
    print("========================================\n")

    return prediction_cache

def apply_citizen_report_overlay(predictions):
    """
    Adds validated citizen reports as a real-time risk escalation layer.

    The original ML prediction cache is NOT modified.
    If more than 5 validated reports fall in the same grid,
    that grid is escalated to HIGH risk.
    """

    # Make copies so the original prediction cache remains unchanged
    updated_predictions = [
        dict(prediction)
        for prediction in predictions
    ]

    # Default values for every grid
    for prediction in updated_predictions:
        prediction["citizen_report_count"] = 0
        prediction["citizen_report_escalated"] = False

    conn = get_connection()

    if conn is None:
        return updated_predictions

    cursor = conn.cursor(dictionary=True)

    try:

        # Only POLICE-VALIDATED citizen reports are counted
        cursor.execute("""
            SELECT
                grid_id,
                latitude,
                longitude,
                COUNT(*) AS report_count
            FROM citizen_reports
            WHERE validated = TRUE
            GROUP BY grid_id, latitude, longitude
        """)

        reports = cursor.fetchall()

    finally:

        cursor.close()
        conn.close()

    if not reports:
        return updated_predictions

    # ------------------------------------------------------
    # Prepare valid grid coordinates
    # ------------------------------------------------------

    valid_grids = grid_locations[
        grid_locations["Latitude"].between(12.7, 13.2)
        &
        grid_locations["Longitude"].between(77.3, 77.9)
    ].copy()

    if valid_grids.empty:
        return updated_predictions

    grid_ids = (
        valid_grids["Grid_ID"]
        .astype(str)
        .str.strip()
        .values
    )

    grid_lats = (
        valid_grids["Latitude"]
        .astype(float)
        .values
    )

    grid_lngs = (
        valid_grids["Longitude"]
        .astype(float)
        .values
    )

    # ------------------------------------------------------
    # Map predictions by Grid ID
    # ------------------------------------------------------

    prediction_map = {
        str(prediction["grid_id"]).strip(): prediction
        for prediction in updated_predictions
    }

    # ------------------------------------------------------
    # Count citizen reports per grid
    # ------------------------------------------------------

    grid_report_counts = {}

    for report in reports:

        try:

            report_count = int(
                report["report_count"]
            )

        except (TypeError, ValueError):

            continue

        # --------------------------------------------------
        # Use stored Grid ID whenever available
        # --------------------------------------------------

        if report.get("grid_id"):

            grid_id = str(
                report["grid_id"]
            ).strip()

        # --------------------------------------------------
        # Fallback for old reports without Grid ID
        # --------------------------------------------------

        else:

            try:

                report_lat = float(
                    report["latitude"]
                )

                report_lng = float(
                    report["longitude"]
                )

            except (TypeError, ValueError):

                continue

            distances = (
                (grid_lats - report_lat) ** 2
                +
                (grid_lngs - report_lng) ** 2
            )

            nearest_index = distances.argmin()

            grid_id = grid_ids[
                nearest_index
            ]

        # --------------------------------------------------
        # Add report count to that grid
        # --------------------------------------------------

        grid_report_counts[grid_id] = (
            grid_report_counts.get(
                grid_id,
                0
            )
            +
            report_count
        )

        print(
            f"CITIZEN REPORT → "
            f"grid={grid_id}, "
            f"count={grid_report_counts[grid_id]}"
        )

    # ------------------------------------------------------
    # DEBUG: show final report counts
    # ------------------------------------------------------

    print(
        "\n========== CITIZEN REPORT GRID COUNTS =========="
    )

    print(grid_report_counts)

    print(
        "=================================================\n"
    )

    # ------------------------------------------------------
    # Apply risk escalation
    # ------------------------------------------------------

    for grid_id, report_count in grid_report_counts.items():

        prediction = prediction_map.get(
            grid_id
        )

        if prediction is None:

            print(
                f"CITIZEN REPORT → "
                f"Grid {grid_id} not found in predictions"
            )

            continue

        # Store report count
        prediction[
            "citizen_report_count"
        ] = report_count

        # MORE THAN 5 REPORTS → HIGH
        if report_count > CITIZEN_REPORT_THRESHOLD:

            prediction["risk_level"] = 2

            prediction[
                "citizen_report_escalated"
            ] = True

            print(
                f"CITIZEN REPORT ESCALATION → "
                f"grid={grid_id}, "
                f"reports={report_count}, "
                f"risk=HIGH"
            )

    return updated_predictions
def generate_heatmap_data():

    global history_full, grid_coordinates

    # Historical crime count per grid
    heatmap_df = (
        history_full
        .groupby("Grid_ID", as_index=False)["Crime_Count"]
        .sum()
    )

    heatmap_df["Grid_ID"] = (
        heatmap_df["Grid_ID"]
        .astype(str)
        .str.strip()
    )

    merged = heatmap_df.merge(
        grid_coordinates,
        on="Grid_ID",
        how="inner"
    )

    coords = merged[["Latitude", "Longitude"]].values

    # Weight each point by crime count
    sample_weights = merged["Crime_Count"].values

    kde = KernelDensity(
        kernel="gaussian",
        bandwidth=0.01
    )

    kde.fit(coords, sample_weight=sample_weights)

    log_density = kde.score_samples(coords)

    density = np.exp(log_density)

    density = density / density.max()

    merged["Density"] = density

    return [
        {
            "grid_id": row.Grid_ID,
            "lat": float(row.Latitude),
            "lng": float(row.Longitude),
            "weight": float(row.Density)
        }
        for row in merged.itertuples()
    ]
# ==========================================================
# PREDICT SINGLE GRID
# ==========================================================

@app.route("/predict", methods=["POST"])
def predict():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "Request body is missing."
        }), 400

    if "grid_id" not in data:

        return jsonify({
            "error": "grid_id is required."
        }), 400

    grid_id = str(data["grid_id"]).strip()

    demo_mode = data.get(
        "demo_mode",
        False
    )

    result = predict_single_grid(
        grid_id,
        demo_mode
    )

    return jsonify(result)
# ==========================================================
# PREDICT ALL GRIDS
# ==========================================================
@app.route("/predict-all", methods=["GET"])
def predict_all():
    """Return predictions with validated citizen-report risk escalation."""

    results = generate_prediction_cache()

    # Apply real-time citizen-report overlay
    results = apply_citizen_report_overlay(results)

    user = get_current_user()

    if user and user.get("role") == "POLICE":

        station = user.get("police_station")

        if not station:
            return jsonify({
                "error": "Police station is not assigned to this account."
            }), 400

        results = [
            item
            for item in results
            if item.get("police_station") == station
        ]

    return jsonify(results)

# @app.route("/predict-all", methods=["GET"])
# def predict_all():
#     print("Entered /predict-all")

#     results = []

#     unique_grids = grid_map["Grid_ID"].dropna().unique()

#     print(f"Total grids: {len(unique_grids)}")

#     for i, grid_id in enumerate(unique_grids):

#         print(f"Processing {i+1}/{len(unique_grids)} : {grid_id}")

#         prediction = predict_single_grid(grid_id)
#         results.append(prediction)

#     print("Finished!")

#     return jsonify(results)
@app.route("/gcn-graph", methods=["GET"])
def gcn_graph():

    predictions = generate_prediction_cache()
    # Apply validated citizen-report escalation
    predictions = apply_citizen_report_overlay(predictions)

    prediction_map = {
        p["grid_id"]: p
        for p in predictions
    }

    # -------------------------------------------------
    # Split by risk
    # -------------------------------------------------

    high = []
    medium = []
    low = []

    for p in predictions:

        if p["risk_level"] == 2:
            high.append(p["grid_id"])

        elif p["risk_level"] == 1:
            medium.append(p["grid_id"])

        else:
            low.append(p["grid_id"])

    selected = set()

    selected.update(high[:10])
    selected.update(medium[:10])
    selected.update(low[:10])

    # -------------------------------------------------
    # Build Nodes (with coordinates)
    # -------------------------------------------------

    nodes = []

    for grid in selected:

        p = prediction_map[grid]

        coord = grid_locations[
            grid_locations["Grid_ID"] == grid
        ]

        if coord.empty:
            continue

        lat = float(coord.iloc[0]["Latitude"])
        lng = float(coord.iloc[0]["Longitude"])

        # Ignore invalid coordinates
        if not (
            12.7 <= lat <= 13.2 and
            77.3 <= lng <= 77.9
        ):
            continue

        nodes.append({

            "id": grid,

            "risk": p["risk_level"],

            "station": p["police_station"],

            "area": p["area_name"],

            "lat": lat,

            "lng": lng

        })

    # -------------------------------------------------
    # Remove edges whose nodes don't exist
    # -------------------------------------------------

    valid_ids = {
        node["id"]
        for node in nodes
    }

    links = []

    for row in gcn_edges.itertuples():

        src = row.Source
        dst = row.Target

        if (
            src in valid_ids and
            dst in valid_ids
        ):

            links.append({

                "source": src,

                "target": dst

            })

    return jsonify({

        "nodes": nodes,

        "links": links

    })

@app.route("/hawkes-heatmap", methods=["GET"])
def hawkes_heatmap():

    global hawkes_df

    df = hawkes_df.copy()
    # Remove old coordinates from Hawkes dataset
    df = df.drop(
    columns=["Latitude", "Longitude"],
    errors="ignore"
)
    # -----------------------------------------
    # Clean IDs
    # -----------------------------------------

    df["Grid_ID"] = (
        df["Grid_ID"]
        .astype(str)
        .str.strip()
    )

    # -----------------------------------------
    # Latest Hawkes value per grid
    # -----------------------------------------

    if "Date" in df.columns:

        df["Date"] = pd.to_datetime(df["Date"])

        df = (
            df.sort_values("Date")
              .groupby("Grid_ID", as_index=False)
              .tail(1)
        )
        # -----------------------------------------
        # Use corrected Bengaluru coordinates
       # -----------------------------------------

        valid_coords = grid_locations[
    [
        "Grid_ID",
        "Latitude",
        "Longitude"
    ]
].copy()

        valid_coords["Grid_ID"] = (
        valid_coords["Grid_ID"]
       .astype(str)
       .str.strip()
)

        df = df.merge(
    valid_coords,
    on="Grid_ID",
    how="inner"
)

        df = df.dropna(
    subset=[
        "Latitude",
        "Longitude",
        "Hawkes_Intensity"
    ]
)
    # Bengaluru Bounding Box
    df = df[
        (df["Latitude"].between(12.7, 13.2)) &
        (df["Longitude"].between(77.3, 77.9))
    ]

    # -----------------------------------------
    # Normalize intensity to 0–10
    # -----------------------------------------

    maximum = df["Hawkes_Intensity"].max()

    if maximum == 0:
        df["Normalized"] = 0
    else:
        df["Normalized"] = (
            df["Hawkes_Intensity"] / maximum
        ) * 10

    # -----------------------------------------
    # Top Hotspots
    # -----------------------------------------

    hotspots = (
        df.sort_values(
            "Normalized",
            ascending=False
        )
        .head(10)
    )

    # -----------------------------------------
    # Heatmap Points
    # -----------------------------------------

    heatmap = []

    for row in df.itertuples():

        heatmap.append({

            "grid_id": row.Grid_ID,

            "lat": float(row.Latitude),

            "lng": float(row.Longitude),

            "intensity": round(
                float(row.Normalized),
                2
            )

        })

    # -----------------------------------------
    # Hotspot Panel
    # -----------------------------------------

    top = []

    for row in hotspots.itertuples():

        top.append({

            "grid_id": row.Grid_ID,

            "area": row.Village_Area_Name,

            "station": row.UnitName,

            "intensity": round(
                float(row.Normalized),
                2
            )

        })

    return jsonify({

        "heatmap": heatmap,

        "top_hotspots": top

    })
# @app.route("/statistics", methods=["GET"])
# def statistics():

#     low = 0
#     medium = 0
#     high = 0

#     unique_grids = grid_map["Grid_ID"].dropna().unique()

#     for grid_id in unique_grids:

#         prediction = predict_single_grid(grid_id)

#         risk = prediction["risk_level"]

#         if risk == 0:
#             low += 1
#         elif risk == 1:
#             medium += 1
#         elif risk == 2:
#             high += 1

#     return jsonify({
#         "total_grids": len(unique_grids),
#         "low": low,
#         "medium": medium,
#         "high": high
#     })

@app.route("/statistics", methods=["GET"])
def statistics():

    # Generate the normal AI predictions
    predictions = generate_prediction_cache()

    # IMPORTANT:
    # Apply the existing citizen-report escalation
    # before counting Low / Medium / High.
    predictions = apply_citizen_report_overlay(
        predictions
    )

    low = 0
    medium = 0
    high = 0

    for prediction in predictions:

        risk = prediction["risk_level"]

        if risk == 0:
            low += 1

        elif risk == 1:
            medium += 1

        elif risk == 2:
            high += 1

    return jsonify({

        "total_grids": len(predictions),

        "low": low,

        "medium": medium,

        "high": high

    })
# ==========================================================
# HEALTH CHECK
# ==========================================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({

        "message": "AI Crime Prediction Backend Running",

        "available_endpoints": [

            "POST /predict",

            "GET /predict-all"

        ]

    })

@app.route("/patrol-optimization", methods=["POST"])
def patrol_optimization():
    try:
        user = get_current_user()

        if user is None:
            return jsonify({
                "success": False,
                "error": "Authentication required."
            }), 401

        data = request.get_json(silent=True) or {}

        # Police: station MUST come from the authenticated account.
        if user["role"] == "POLICE":
            police_station = (user.get("police_station") or "").strip()
            if not police_station:
                return jsonify({
                    "success": False,
                    "error": "Police station is not assigned to this account."
                }), 400

        # Admin: station may be selected by the frontend.
        elif user["role"] == "ADMIN":
            police_station = str(
                data.get("police_station", "")
            ).strip()

            if not police_station:
                return jsonify({
                    "success": False,
                    "error": "police_station is required for admin."
                }), 400

        else:
            return jsonify({
                "success": False,
                "error": "You do not have permission to access patrol optimization."
            }), 403

        predictions = generate_prediction_cache()
        predictions = apply_citizen_report_overlay(predictions)

        patrol_plan = recommend_patrols(
            predictions,
            police_station
        )

        return jsonify({
            "success": True,
            "police_station": police_station,
            "total_grids": len(predictions),
            "patrols": patrol_plan
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route("/police-stations", methods=["GET"])
def get_police_stations():
    user = get_current_user()

    if user is None:
        return jsonify({"error": "Authentication required."}), 401

    if user["role"] == "POLICE":
        station = (user.get("police_station") or "").strip()
        if not station:
            return jsonify({"error": "Police station is not assigned."}), 400
        return jsonify({
            "success": True,
            "stations": [station]
        }), 200

    if user["role"] != "ADMIN":
        return jsonify({"error": "You do not have permission to access police stations."}), 403

    predictions = generate_prediction_cache()

    stations = sorted({
        prediction["police_station"]
        for prediction in predictions
        if prediction.get("police_station")
    })

    return jsonify({
        "success": True,
        "stations": stations
    }), 200
@app.route("/citizen-report-count", methods=["GET"])
def citizen_report_count():

    try:

        conn = get_connection()

        cursor = conn.cursor(
    buffered=True
)

        cursor.execute("""
        SELECT COUNT(*)
        FROM citizen_reports
         """)

        result = cursor.fetchone()

        citizen_reports = int(result[0]) if result and result[0] is not None else 0

        print("TOTAL CITIZEN REPORTS:", citizen_reports)

        cursor.close()
        conn.close()

        return jsonify({
    "success": True,
    "count": citizen_reports
})

    except Exception as e:

        print(
            "Citizen report count error:",
            str(e)
        )

        return jsonify({
            "success": False,
            "count": 0,
            "error": str(e)
        }), 500

@app.route("/dashboard-analytics", methods=["GET"])
def dashboard_analytics():

    global prediction_cache
    global station_df

    if prediction_cache is None:
        generate_prediction_cache()

    high = sum(
        1 for p in prediction_cache
        if p["risk_level"] == 2
    )

    medium = sum(
        1 for p in prediction_cache
        if p["risk_level"] == 1
    )

    low = sum(
        1 for p in prediction_cache
        if p["risk_level"] == 0
    )

    conn = get_connection()

    cursor = conn.cursor(
    dictionary=True,
    buffered=True
)

    cursor.execute("""
    SELECT COUNT(*) AS citizen_report_count
    FROM citizen_reports
""")

    citizen_result = cursor.fetchone()

    citizen_reports = (
    int(citizen_result["citizen_report_count"])
    if citizen_result
    else 0
)

    cursor.close()
    conn.close()

    trend = (
    history_full
    .groupby(["Year", "Week"])["Crime_Count"]
    .sum()
    .reset_index()
)

    trend["label"] = (
    trend["Year"].astype(str)
    + "-W" +
    trend["Week"].astype(str)
)

    return jsonify({

    "cards": {

        "total_grids": len(prediction_cache),

        "high_risk": high,

        "medium_risk": medium,

        "low_risk": low,

        "citizen_reports": citizen_reports,

        "police_stations": station_df["UnitName"].nunique()

    },

   "crime_trend":
    trend[["label", "Crime_Count"]]
    .tail(20)
    .rename(columns={
        "label": "week",
        "Crime_Count": "crime_count"
    })
    .to_dict(orient="records")

})

@app.route("/heatmap-data", methods=["GET"])
def heatmap_data():

    heatmap_file = os.path.join(
        BASE_DIR,
        "cache",
        "kde_heatmap.json"
    )

    if not os.path.exists(heatmap_file):
        return jsonify({
            "error": "KDE cache not found."
        }), 404

    with open(heatmap_file, "r") as f:
        data = json.load(f)

    return jsonify(data)

# Visualization endpoints 

@app.route("/lstm-trend", methods=["GET"])
def lstm_trend():

    # Example data
    data = [
        {"week": 1, "risk": 0},
        {"week": 2, "risk": 0},
        {"week": 3, "risk": 1},
        {"week": 4, "risk": 1},
        {"week": 5, "risk": 2},
        {"week": 6, "risk": 2},
        {"week": 7, "risk": 1},
        {"week": 8, "risk": 2},
    ]

    return jsonify(data)
# ==========================================================
# SMART CITY HOTSPOTS
# ==========================================================

# SMART_CITY_HOTSPOTS_CACHE = None


# @app.route("/smart-city-hotspots", methods=["GET"])
# def smart_city_hotspots():

#     global SMART_CITY_HOTSPOTS_CACHE

#     try:

#         if SMART_CITY_HOTSPOTS_CACHE is not None:
#             return jsonify(SMART_CITY_HOTSPOTS_CACHE)

#         all_hotspots = []

#         smart_cities = [
#             "Bengaluru",
#             "Belagavi",
#             "Davanagere",
#             "Hubballi-Dharwad",
#             "Mangaluru",
#             "Shivamogga",
#             "Tumakuru"
#         ]

#         for city in smart_cities:

#             city_hotspots = get_smart_city_hotspots(city)

#             for point in city_hotspots:
#                 point["city"] = city
#                 all_hotspots.append(point)

#         SMART_CITY_HOTSPOTS_CACHE = {
#             "success": True,
#             "hotspots": all_hotspots,
#             "count": len(all_hotspots)
#         }

#         return jsonify(SMART_CITY_HOTSPOTS_CACHE)

#     except Exception as e:

#         return jsonify({
#             "success": False,
#             "error": str(e)
#         }), 500


# @app.route("/smart-cities", methods=["GET"])
# def smart_cities():

#     try:

#         return jsonify({
#             "success": True,
#             "cities": get_smart_city_summary()
#         })

#     except Exception as e:

#         return jsonify({
#             "success": False,
#             "error": str(e)
#         }), 500

# ==========================================================
# MODEL PERFORMANCE METRICS
# ==========================================================
@app.route("/model-metrics", methods=["GET"])
def model_metrics():
    """Return validation metrics generated during model training."""
    try:
        gcn_file = os.path.join(
            BASE_DIR,
            "model_visualizations",
            "gcn",
            "gcn_training_history.csv"
        )

        lstm_file = os.path.join(
            BASE_DIR,
            "model_visualizations",
            "lstm_training_history.csv"
        )

        gcn_history = pd.read_csv(gcn_file)
        lstm_history = pd.read_csv(lstm_file)

        return jsonify({
            "success": True,

            "gcn_val_accuracy": round(
                float(gcn_history["val_accuracy"].iloc[-1]) * 100, 2
            ),

            "gcn_val_loss": round(
                float(gcn_history["val_loss"].iloc[-1]), 4
            ),

            "gcn_epochs": int(
                gcn_history["epoch"].iloc[-1]
            ),

            "lstm_val_accuracy": round(
                float(lstm_history["validation_accuracy"].iloc[-1]), 2
            ),

            "lstm_val_loss": round(
                float(lstm_history["validation_loss"].iloc[-1]), 4
            ),

            "lstm_epochs": int(
                lstm_history["epoch"].iloc[-1]
            )
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500
# ==========================================================
# RUN SERVER
# ==========================================================
print("Loading prediction cache...")

generate_prediction_cache()

print("Prediction cache ready.\n")

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )