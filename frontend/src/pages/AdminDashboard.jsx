import { useEffect, useState } from "react";

import api from "../services/api";
import DashboardLayout from "../layouts/DashboardLayout";
import HawkesHeatmap from "../components/models/HawkesHeatmap";
import HawkesSidebar from "../components/models/HawkesSidebar";
import KDEHeatmap from "../components/models/KDEHeatmap";
import AIPredictionMap from "../components/models/AIPredictionMap";

import DashboardStats from "../components/DashboardStats";



export default function AdminDashboard() {

    const [stats, setStats] = useState({
        total_grids: 0,
        high_risk: 0,
        medium_risk: 0,
        low_risk: 0,
        citizen_reports: 0,
        police_stations: 0,
    });

    const [loading, setLoading] = useState(true);


    // =========================================================
    // LOAD DASHBOARD STATISTICS
    // =========================================================

    useEffect(() => {

    let mounted = true;

    const loadDashboardData = async () => {

        try {

            setLoading(true);

            // =================================================
            // 1. FINAL PREDICTIONS
            // Includes citizen-report risk escalation
            // =================================================

            const predictionResponse =
                await api.get("/predict-all");

            const predictions =
                Array.isArray(predictionResponse.data)
                    ? predictionResponse.data
                    : Array.isArray(
                        predictionResponse.data?.predictions
                    )
                        ? predictionResponse.data.predictions
                        : [];


            // =================================================
            // 2. FINAL RISK COUNTS
            // =================================================

            const highRisk =
                predictions.filter(
                    (prediction) =>
                        Number(prediction?.risk_level) === 2
                ).length;

            const mediumRisk =
                predictions.filter(
                    (prediction) =>
                        Number(prediction?.risk_level) === 1
                ).length;

            const lowRisk =
                predictions.filter(
                    (prediction) =>
                        Number(prediction?.risk_level) === 0
                ).length;


            // =================================================
            // 3. POLICE STATIONS
            // =================================================

            let policeStations = 0;

            try {

                const stationResponse =
                    await api.get("/police-stations");

                const stations =
                    Array.isArray(
                        stationResponse.data?.stations
                    )
                        ? stationResponse.data.stations
                        : [];

                policeStations =
                    stations.length;

            } catch (error) {

                console.warn(
                    "Police station count unavailable:",
                    error
                );

            }


            // =================================================
            // 4. CITIZEN REPORTS
            // =================================================

            let citizenReports = 0;

            try {

                const analyticsResponse =
                    await api.get("/dashboard-analytics");

                console.log(
                    "Dashboard analytics response:",
                    analyticsResponse.data
                );

                citizenReports =
                    Number(
                        analyticsResponse.data?.cards?.citizen_reports
                    ) || 0;

            } catch (error) {

                console.error(
                    "Citizen report count failed:",
                    error
                );

            }


            // =================================================
            // 5. UPDATE ALL DASHBOARD STATS
            // =================================================

            if (!mounted) {
                return;
            }

            setStats({

                total_grids:
                    predictions.length,

                high_risk:
                    highRisk,

                medium_risk:
                    mediumRisk,

                low_risk:
                    lowRisk,

                citizen_reports:
                    citizenReports,

                police_stations:
                    policeStations

            });


            console.log(
                "FINAL DASHBOARD STATS:",
                {
                    total_grids: predictions.length,
                    high_risk: highRisk,
                    medium_risk: mediumRisk,
                    low_risk: lowRisk,
                    citizen_reports: citizenReports,
                    police_stations: policeStations
                }
            );


        } catch (error) {

            console.error(
                "Dashboard loading failed:",
                error
            );

        } finally {

            if (mounted) {
                setLoading(false);
            }

        }

    };


    loadDashboardData();

    return () => {
        mounted = false;
    };

}, []);

    return (
        <DashboardLayout>
            <div className="admin-page">
                <section
                    className="portal-hero"
                    style={{  backgroundImage: "url('/portal/Twilight City Heatmap Overlay.png')" }}
                >
                    <div className="portal-hero-content">
                        <span className="portal-kicker">SMART INDIAN CITIES <b>•</b> BENGALURU</span>

                        <h1>
                            AI-Based Predictive Crime Analysis
                            <br />
                            &amp; Hotspot Detection System
                        </h1>

                        <p>
                            Data-driven spatial and temporal intelligence for
                            hotspot detection, patrol planning and community safety.
                        </p>

                        <div className="hero-pills">
                            <span>
                                <b className="hero-pill-icon hero-pill-blue">✓</b>
                                Data-Driven Policing
                            </span>

                            <span>
                                <b className="hero-pill-icon hero-pill-green">◆</b>
                                Proactive Risk Analysis
                            </span>

                            <span>
                                <b className="hero-pill-icon hero-pill-red">●</b>
                                Safer Communities
                            </span>
                        </div>
                    </div>
                </section>

                <DashboardStats stats={stats} loading={loading} />

                <section className="dashboard-map-section">
                    <div className="section-heading-row">
                        <div>
                            <span className="portal-kicker">LIVE INTELLIGENCE</span>
                            <h2>AI Predicted Crime Hotspots</h2>
                            <p>Explore predicted risk across Bengaluru grids and police-station areas.</p>
                        </div>
                    </div>
                    <div className="dashboard-map-card"><AIPredictionMap /></div>
                </section>

                

                <section className="analysis-grid-section">
                    <div className="section-heading-row">
                        <div>
                            <span className="portal-kicker">ANALYTICS LAYERS</span>
                            <h2>Crime Pattern Intelligence</h2>
                            
                        </div>
                    </div>
                    <div className="analytics-panels">
                        <article className="analytics-panel"><h3>KDE Crime Density</h3><p>Spatial density of historical crime activity.</p><KDEHeatmap /></article>
                        <article className="analytics-panel"><h3>Hawkes Crime Intensity</h3><p>Crime contagion intensity across Bengaluru grids.</p><HawkesHeatmap /></article>
                    </div>
                    <div className="hawkes-support"><HawkesSidebar /></div>
                </section>
            </div>
        </DashboardLayout>
    );
}
