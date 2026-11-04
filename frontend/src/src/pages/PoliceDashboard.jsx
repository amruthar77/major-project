import React, { useEffect, useMemo, useState } from "react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap
} from "react-leaflet";

import L from "leaflet";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

import "leaflet/dist/leaflet.css";


// ============================================================
// RISK HELPERS
// ============================================================

const getRiskLabel = (risk) => {

    if (Number(risk) === 2) {
        return "High";
    }

    if (Number(risk) === 1) {
        return "Medium";
    }

    return "Low";
};


const getRiskColor = (risk) => {

    if (Number(risk) === 2) {
        return "#ef4444";
    }

    if (Number(risk) === 1) {
        return "#f59e0b";
    }

    return "#22c55e";
};


// ============================================================
// LOCATION MARKER
// ============================================================

const createRiskMarker = (risk) => {

    const color = getRiskColor(risk);

    return L.divIcon({

        className: "",

        html: `
            <div style="
                position: relative;
                width: 34px;
                height: 42px;
                display: flex;
                justify-content: center;
                align-items: flex-start;
            ">

                <div style="
                    width: 30px;
                    height: 30px;
                    background: ${color};
                    border: 3px solid white;
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    box-shadow:
                        0 3px 10px rgba(0,0,0,0.28),
                        0 0 0 4px ${color}33;
                    position: absolute;
                    top: 2px;
                "></div>

                <div style="
                    width: 8px;
                    height: 8px;
                    background: white;
                    border-radius: 50%;
                    position: absolute;
                    top: 13px;
                    left: 13px;
                    z-index: 2;
                "></div>

            </div>
        `,

        iconSize: [34, 42],
        iconAnchor: [17, 42],
        popupAnchor: [0, -40]

    });
};


// ============================================================
// MAP CONTROLLER
// Automatically fits the officer's station hotspots
// ============================================================

function StationMapController({ spots }) {

    const map = useMap();

    useEffect(() => {

        if (!spots || spots.length === 0) {
            return;
        }

        const points = spots
            .map((spot) => {

                const lat =
                    Number(
                        spot?.coordinates?.lat
                    );

                const lng =
                    Number(
                        spot?.coordinates?.lng
                    );

                if (
                    !Number.isFinite(lat) ||
                    !Number.isFinite(lng)
                ) {
                    return null;
                }

                return [lat, lng];

            })
            .filter(Boolean);


        if (points.length === 0) {
            return;
        }


        // Only one hotspot
        if (points.length === 1) {

            map.flyTo(
                points[0],
                14,
                {
                    duration: 1
                }
            );

            return;
        }


        // Multiple hotspots
        map.fitBounds(
            points,
            {
                padding: [60, 60],
                maxZoom: 14,
                animate: true
            }
        );

    }, [spots, map]);


    return null;
}


// ============================================================
// POLICE DASHBOARD
// ============================================================

export default function PoliceDashboard() {

    const navigate = useNavigate();

    const {
        user,
        logout
    } = useAuth();


    const [predictions, setPredictions] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    // ========================================================
    // LOGOUT
    // ========================================================

    const handleLogout = async () => {

        await logout();

        navigate("/login");

    };


    // ========================================================
    // LOAD AI PREDICTIONS
    // ========================================================

    useEffect(() => {

        let mounted = true;


        const loadPredictions = async () => {

            try {

                setLoading(true);

                setError("");


                const response =
                    await api.get("/predict-all");


                let data = [];


                if (
                    Array.isArray(
                        response.data
                    )
                ) {

                    data =
                        response.data;

                } else if (
                    Array.isArray(
                        response.data?.predictions
                    )
                ) {

                    data =
                        response.data.predictions;

                }


                if (mounted) {

                    setPredictions(
                        data
                    );

                }


            } catch (err) {

                console.error(
                    "Police station map loading failed:",
                    err
                );


                if (mounted) {

                    setError(
                        "Unable to load station crime predictions."
                    );

                }

            } finally {

                if (mounted) {

                    setLoading(false);

                }

            }

        };


        loadPredictions();


        return () => {

            mounted = false;

        };

    }, []);


    // ========================================================
    // LOGGED-IN POLICE STATION
    // ========================================================

    const stationName =
        String(
            user?.police_station || ""
        ).trim();


    // ========================================================
    // FILTER PREDICTIONS FOR THIS POLICE STATION
    // ========================================================

    const stationPredictions =
        useMemo(() => {

            if (!stationName) {
                return [];
            }


            const normalizedStation =
                stationName.toLowerCase();


            return predictions.filter(
                (spot) => {

                    const spotStation =
                        String(
                            spot?.police_station || ""
                        )
                            .trim()
                            .toLowerCase();


                    const risk =
                        Number(
                            spot?.risk_level
                        );


                    const lat =
                        Number(
                            spot?.coordinates?.lat
                        );


                    const lng =
                        Number(
                            spot?.coordinates?.lng
                        );


                    return (

                        spotStation ===
                        normalizedStation

                        &&

                        (
                            risk === 0 ||
                            risk === 1 ||
                            risk === 2
                        )

                        &&

                        Number.isFinite(lat)

                        &&

                        Number.isFinite(lng)

                        &&

                        lat >= 12.7
                        && lat <= 13.2

                        &&

                        lng >= 77.3
                        && lng <= 77.9

                    );

                }
            );

        }, [
            predictions,
            stationName
        ]);


    // ========================================================
    // RISK COUNTS
    // ========================================================

    const highRiskCount =
        stationPredictions.filter(
            (spot) =>
                Number(
                    spot?.risk_level
                ) === 2
        ).length;


    const mediumRiskCount =
        stationPredictions.filter(
            (spot) =>
                Number(
                    spot?.risk_level
                ) === 1
        ).length;


    const lowRiskCount =
        stationPredictions.filter(
            (spot) =>
                Number(
                    spot?.risk_level
                ) === 0
        ).length;


    // ========================================================
    // LOADING
    // ========================================================

    if (loading) {

        return (

            <div
                style={styles.loadingPage}
            >

                <div
                    style={styles.loadingCard}
                >

                    <div
                        style={styles.loadingIcon}
                    >
                        🚔
                    </div>

                    <h2>
                        Loading Station Intelligence...
                    </h2>

                    <p>
                        Preparing predicted crime
                        hotspots for your police station.
                    </p>

                </div>

            </div>

        );

    }


    // ========================================================
    // MAIN PAGE
    // ========================================================

    return (

        <div
            style={styles.page}
        >

            {/* ==================================================
                HEADER
            ================================================== */}

            <header
                style={styles.header}
            >

                <div>

                    <div
                        style={styles.brandLabel}
                    >
                        SMART CITY OPERATIONS
                    </div>

                    <h1
                        style={styles.title}
                    >
                        Police Crime Intelligence
                    </h1>

                    <p
                        style={styles.subtitle}
                    >
                        Station-specific crime risk
                        & hotspot monitoring
                    </p>

                </div>


                <div
                    style={styles.userSection}
                >

                    <div
                        style={styles.userInfo}
                    >

                        <strong>
                            {user?.name ||
                                "Police Officer"}
                        </strong>

                        <span>
                            {stationName ||
                                "Assigned Police Station"}
                        </span>

                    </div>


                    <button
                        onClick={
                            handleLogout
                        }
                        style={
                            styles.logoutButton
                        }
                    >
                        Logout
                    </button>

                </div>

            </header>


            {/* ==================================================
                STATION HERO
            ================================================== */}

            <section
                style={styles.hero}
            >

                <div>

                    <div
                        style={styles.heroLabel}
                    >
                        POLICE STATION
                    </div>

                    <h2
                        style={styles.heroTitle}
                    >
                        {stationName ||
                            "Assigned Police Station"}
                    </h2>

                    <p
                        style={styles.heroText}
                    >
                        Real-time AI-predicted crime
                        risk within your station
                        jurisdiction.
                    </p>

                </div>


                <div
                    style={styles.liveBadge}
                >

                    <span
                        style={
                            styles.liveDot
                        }
                    ></span>

                    LIVE INTELLIGENCE

                </div>

            </section>


            {/* ==================================================
                QUICK ACTIONS
            ================================================== */}

            <section
                style={styles.actionsSection}
            >

                <h2
                    style={styles.actionsTitle}
                >
                    Station Operations
                </h2>


                <div
                    style={styles.actionsGrid}
                >

                    <button
                        style={styles.actionCard}
                        onClick={() =>
                            navigate("/patrol")
                        }
                    >

                        <span
                            style={styles.actionIcon}
                        >
                            🚔
                        </span>

                        <div>

                            <strong>
                                Patrol Optimization
                            </strong>

                            <p>
                                Plan patrol routes
                                around priority
                                hotspots.
                            </p>

                        </div>

                    </button>


                    <button
                        style={styles.actionCard}
                        onClick={() =>
                            navigate("/reports")
                        }
                    >

                        <span
                            style={styles.actionIcon}
                        >
                            📋
                        </span>

                        <div>

                            <strong>
                                Citizen Reports
                            </strong>

                            <p>
                                Review and validate
                                community reports.
                            </p>

                        </div>

                    </button>


                    <button
                        style={styles.actionCard}
                        onClick={() =>
                            navigate("/prediction")
                        }
                    >

                        <span
                            style={styles.actionIcon}
                        >
                            📊
                        </span>

                        <div>

                            <strong>
                                Crime Analysis
                            </strong>

                            <p>
                                View the complete
                                crime analysis system.
                            </p>

                        </div>

                    </button>

                </div>

            </section>



            {/* ==================================================
                ERROR
            ================================================== */}

            {error && (

                <div
                    style={styles.errorBox}
                >
                    {error}
                </div>

            )}


            {/* ==================================================
                RISK SUMMARY
            ================================================== */}

            <section
                style={styles.summaryGrid}
            >

                <div
                    style={{
                        ...styles.summaryCard,
                        borderTop:
                            "4px solid #ef4444"
                    }}
                >

                    <span
                        style={styles.summaryLabel}
                    >
                        HIGH RISK
                    </span>

                    <strong
                        style={{
                            ...styles.summaryValue,
                            color: "#dc2626"
                        }}
                    >
                        {highRiskCount}
                    </strong>

                    <span
                        style={styles.summaryDescription}
                    >
                        Priority locations
                    </span>

                </div>


                <div
                    style={{
                        ...styles.summaryCard,
                        borderTop:
                            "4px solid #f59e0b"
                    }}
                >

                    <span
                        style={styles.summaryLabel}
                    >
                        MEDIUM RISK
                    </span>

                    <strong
                        style={{
                            ...styles.summaryValue,
                            color: "#d97706"
                        }}
                    >
                        {mediumRiskCount}
                    </strong>

                    <span
                        style={styles.summaryDescription}
                    >
                        Locations requiring attention
                    </span>

                </div>


                <div
                    style={{
                        ...styles.summaryCard,
                        borderTop:
                            "4px solid #22c55e"
                    }}
                >

                    <span
                        style={styles.summaryLabel}
                    >
                        LOW RISK
                    </span>

                    <strong
                        style={{
                            ...styles.summaryValue,
                            color: "#16a34a"
                        }}
                    >
                        {lowRiskCount}
                    </strong>

                    <span
                        style={styles.summaryDescription}
                    >
                        Lower-risk locations
                    </span>

                </div>


                <div
                    style={{
                        ...styles.summaryCard,
                        borderTop:
                            "4px solid #3b82f6"
                    }}
                >

                    <span
                        style={styles.summaryLabel}
                    >
                        TOTAL HOTSPOTS
                    </span>

                    <strong
                        style={{
                            ...styles.summaryValue,
                            color: "#2563eb"
                        }}
                    >
                        {
                            stationPredictions.length
                        }
                    </strong>

                    <span
                        style={styles.summaryDescription}
                    >
                        Predicted grid locations
                    </span>

                </div>

            </section>


            {/* ==================================================
                MAP SECTION
            ================================================== */}

            <section
                style={styles.mapSection}
            >

                <div
                    style={styles.mapHeader}
                >

                    <div>

                        <h2
                            style={styles.mapTitle}
                        >
                            Crime Risk Map
                        </h2>

                        <p
                            style={styles.mapSubtitle}
                        >
                            AI-predicted crime risk
                            across {stationName}
                        </p>

                    </div>


                    {/* LEGEND */}

                    <div
                        style={styles.legend}
                    >

                        <div
                            style={styles.legendItem}
                        >

                            <span
                                style={{
                                    ...styles.legendDot,
                                    background:
                                        "#ef4444"
                                }}
                            ></span>

                            High

                        </div>


                        <div
                            style={styles.legendItem}
                        >

                            <span
                                style={{
                                    ...styles.legendDot,
                                    background:
                                        "#f59e0b"
                                }}
                            ></span>

                            Medium

                        </div>


                        <div
                            style={styles.legendItem}
                        >

                            <span
                                style={{
                                    ...styles.legendDot,
                                    background:
                                        "#22c55e"
                                }}
                            ></span>

                            Low

                        </div>

                    </div>

                </div>


                {/* MAP */}

                <div
                    style={styles.mapWrapper}
                >

                    {stationPredictions.length === 0 ? (

                        <div
                            style={
                                styles.emptyMap
                            }
                        >

                            <div
                                style={
                                    styles.emptyIcon
                                }
                            >
                                📍
                            </div>

                            <h3>
                                No predicted hotspots
                            </h3>

                            <p>
                                No AI prediction
                                locations are currently
                                available for{" "}
                                <strong>
                                    {stationName}
                                </strong>.
                            </p>

                        </div>

                    ) : (

                        <MapContainer
                            center={[
                                12.9716,
                                77.5946
                            ]}
                            zoom={11}
                            scrollWheelZoom={true}
                            style={{
                                height: "620px",
                                width: "100%"
                            }}
                        >

                            <TileLayer
                                attribution="&copy; OpenStreetMap contributors"
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />


                            <StationMapController
                                spots={
                                    stationPredictions
                                }
                            />


                            {stationPredictions.map(
                                (spot, index) => {

                                    const lat =
                                        Number(
                                            spot?.coordinates?.lat
                                        );

                                    const lng =
                                        Number(
                                            spot?.coordinates?.lng
                                        );

                                    const risk =
                                        Number(
                                            spot?.risk_level
                                        );

                                    const riskLabel =
                                        getRiskLabel(
                                            risk
                                        );

                                    return (

                                        <Marker
                                            key={
                                                spot?.grid_id ||
                                                index
                                            }
                                            position={[
                                                lat,
                                                lng
                                            ]}
                                            icon={
                                                createRiskMarker(
                                                    risk
                                                )
                                            }
                                        >

                                            <Popup>

                                                <div
                                                    style={{
                                                        minWidth:
                                                            "210px",
                                                        fontFamily:
                                                            "Inter, system-ui, sans-serif"
                                                    }}
                                                >

                                                    <div
                                                        style={{
                                                            fontSize:
                                                                "11px",
                                                            color:
                                                                "#64748b",
                                                            marginBottom:
                                                                "4px"
                                                        }}
                                                    >
                                                        PREDICTED
                                                        HOTSPOT
                                                    </div>


                                                    <div
                                                        style={{
                                                            fontSize:
                                                                "17px",
                                                            fontWeight:
                                                                "700",
                                                            color:
                                                                "#172033",
                                                            marginBottom:
                                                                "10px"
                                                        }}
                                                    >
                                                        {
                                                            spot?.village_area_name ||
                                                            spot?.area ||
                                                            "Unknown Area"
                                                        }
                                                    </div>


                                                    <div
                                                        style={{
                                                            marginBottom:
                                                                "6px"
                                                        }}
                                                    >
                                                        <strong>
                                                            Police Station:
                                                        </strong>{" "}
                                                        {
                                                            spot?.police_station ||
                                                            stationName
                                                        }
                                                    </div>


                                                    <div
                                                        style={{
                                                            marginBottom:
                                                                "6px"
                                                        }}
                                                    >
                                                        <strong>
                                                            Grid ID:
                                                        </strong>{" "}
                                                        {
                                                            spot?.grid_id ||
                                                            "N/A"
                                                        }
                                                    </div>


                                                    <div
                                                        style={{
                                                            marginBottom:
                                                                "6px"
                                                        }}
                                                    >
                                                        <strong>
                                                            Risk:
                                                        </strong>{" "}

                                                        <span
                                                            style={{
                                                                color:
                                                                    getRiskColor(
                                                                        risk
                                                                    ),
                                                                fontWeight:
                                                                    "700"
                                                            }}
                                                        >
                                                            {
                                                                riskLabel
                                                            }
                                                        </span>

                                                    </div>


                                                    <div
                                                        style={{
                                                            fontSize:
                                                                "11px",
                                                            color:
                                                                "#64748b",
                                                            marginTop:
                                                                "8px"
                                                        }}
                                                    >
                                                        Lat:{" "}
                                                        {lat.toFixed(
                                                            6
                                                        )}
                                                        <br />
                                                        Lng:{" "}
                                                        {lng.toFixed(
                                                            6
                                                        )}
                                                    </div>

                                                </div>

                                            </Popup>

                                        </Marker>

                                    );

                                }
                            )}

                        </MapContainer>

                    )}

                </div>

            </section>




        </div>

    );

}


// ============================================================
// STYLES
// ============================================================

const styles = {

    page: {
        minHeight: "100vh",
        background:
            "linear-gradient(180deg, #f8fbff 0%, #eef5ff 100%)",
        fontFamily:
            "Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        color: "#172033",
        paddingBottom: "50px"
    },


    header: {
        minHeight: "88px",
        background: "#ffffff",
        borderBottom:
            "1px solid #dbe5f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 40px",
        boxSizing: "border-box"
    },


    brandLabel: {
        color: "#0284c7",
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "2px",
        marginBottom: "4px"
    },


    title: {
        margin: 0,
        fontSize: "25px",
        fontWeight: "800",
        color: "#17345f"
    },


    subtitle: {
        margin: "4px 0 0",
        color: "#64748b",
        fontSize: "13px"
    },


    userSection: {
        display: "flex",
        alignItems: "center",
        gap: "22px"
    },


    userInfo: {
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: "3px"
    },


    logoutButton: {
        background: "#ffffff",
        border:
            "1px solid #cbd5e1",
        borderRadius: "8px",
        padding: "10px 17px",
        cursor: "pointer",
        color: "#334155",
        fontWeight: "700"
    },


    hero: {
        margin: "30px 40px 20px",
        padding: "28px 32px",
        borderRadius: "18px",
        background:
            "linear-gradient(110deg, #0f766e 0%, #2563eb 55%, #7c3aed 100%)",
        color: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        boxShadow:
            "0 12px 30px rgba(37, 99, 235, 0.18)"
    },


    heroLabel: {
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "1.8px",
        color: "#bfdbfe"
    },


    heroTitle: {
        margin: "6px 0",
        fontSize: "30px",
        fontWeight: "800"
    },


    heroText: {
        margin: 0,
        color: "#dbeafe",
        fontSize: "14px"
    },


    liveBadge: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "9px 14px",
        borderRadius: "30px",
        background:
            "rgba(255,255,255,0.12)",
        border:
            "1px solid rgba(255,255,255,0.25)",
        fontSize: "11px",
        fontWeight: "800",
        whiteSpace: "nowrap"
    },


    liveDot: {
        width: "8px",
        height: "8px",
        borderRadius: "50%",
        background: "#4ade80"
    },


    errorBox: {
        margin: "0 40px 20px",
        padding: "14px 18px",
        background: "#fef2f2",
        border:
            "1px solid #fecaca",
        color: "#b91c1c",
        borderRadius: "10px",
        fontSize: "13px"
    },


    summaryGrid: {
        margin: "0 40px 22px",
        display: "grid",
        gridTemplateColumns:
            "repeat(4, minmax(0, 1fr))",
        gap: "16px"
    },


    summaryCard: {
        background: "#ffffff",
        border:
            "1px solid #dbe5f0",
        borderRadius: "12px",
        padding: "17px 20px",
        boxShadow:
            "0 5px 18px rgba(30, 64, 175, 0.06)",
        display: "flex",
        flexDirection: "column"
    },


    summaryLabel: {
        color: "#64748b",
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "1px"
    },


    summaryValue: {
        fontSize: "30px",
        fontWeight: "800",
        marginTop: "4px"
    },


    summaryDescription: {
        color: "#94a3b8",
        fontSize: "11px",
        marginTop: "2px"
    },


    mapSection: {
        margin: "0 40px",
        background: "#ffffff",
        border:
            "1px solid #dbe5f0",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow:
            "0 8px 25px rgba(30, 64, 175, 0.08)"
    },


    mapHeader: {
        padding: "18px 22px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottom:
            "1px solid #e2e8f0"
    },


    mapTitle: {
        margin: 0,
        fontSize: "20px",
        color: "#1e3a5f"
    },


    mapSubtitle: {
        margin: "4px 0 0",
        color: "#64748b",
        fontSize: "12px"
    },


    legend: {
        display: "flex",
        gap: "16px",
        alignItems: "center"
    },


    legendItem: {
        display: "flex",
        alignItems: "center",
        gap: "6px",
        fontSize: "11px",
        color: "#475569",
        fontWeight: "700"
    },


    legendDot: {
        width: "10px",
        height: "10px",
        borderRadius: "50%"
    },


    mapWrapper: {
        width: "100%",
        minHeight: "620px"
    },


    emptyMap: {
        minHeight: "620px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc",
        color: "#64748b",
        textAlign: "center"
    },


    emptyIcon: {
        fontSize: "42px",
        marginBottom: "10px"
    },


    actionsSection: {
        margin: "28px 40px 28px"
    },


    actionsTitle: {
        fontSize: "20px",
        color: "#1e3a5f",
        marginBottom: "14px"
    },


    actionsGrid: {
        display: "grid",
        gridTemplateColumns:
            "repeat(3, minmax(0, 1fr))",
        gap: "16px"
    },


    actionCard: {
        border:
            "1px solid #dbe5f0",
        background: "#ffffff",
        borderRadius: "12px",
        padding: "18px",
        display: "flex",
        alignItems: "center",
        gap: "15px",
        textAlign: "left",
        cursor: "pointer",
        boxShadow:
            "0 5px 18px rgba(30, 64, 175, 0.05)"
    },


    actionIcon: {
        fontSize: "27px"
    },


    loadingPage: {
        minHeight: "100vh",
        background: "#f8fbff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily:
            "Inter, system-ui, sans-serif"
    },


    loadingCard: {
        background: "#ffffff",
        border:
            "1px solid #dbe5f0",
        borderRadius: "16px",
        padding: "40px",
        textAlign: "center",
        boxShadow:
            "0 10px 30px rgba(30,64,175,0.08)"
    },


    loadingIcon: {
        fontSize: "42px",
        marginBottom: "10px"
    }

};