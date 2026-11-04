import React, { useEffect, useMemo, useState } from "react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMap
} from "react-leaflet";

import L from "leaflet";

import api from "../../services/api";

import {
    FiSearch,
    FiChevronDown,
    FiX
} from "react-icons/fi";


// ==========================================================
// POLICE STATIONS TO EXCLUDE
// ==========================================================

const EXCLUDED_STATIONS = new Set([
    "Adugodi Traffic PS",
    "Airport Traffic PS",
    "Ashoknagar Traffic PS",
    "BIAL PS",
    "Banasawadi Traffic PS",
    "Banashankari Traffic PS",
    "Basavanagudi Traffic PS",
    "Bellanduru Traffic PS",
    "Byatrarayanapura Traffic PS",
    "Chickpet Traffic PS",
    "Chikkajala Traffic PS",
    "City Market Traffic PS",
    "Cubbonpark Traffic PS",
    "Devanahalli Traffic PS",
    "Electronic City Traffic PS",
    "HSR Lay Out Traffic PS",
    "Halasur Gate Traffic PS",
    "Halasur Traffic PS",
    "Hebbal Traffic PS",
    "Hennur Traffic PS",
    "High Grounds Traffic PS",
    "Hulimavu Traffic PS",
    "Jalahalli Traffic PS",
    "Jayanagar Traffic PS",
    "K G Halli Traffic PS",
    "K.R.Puram Traffic PS",
    "Kamakshipalya Traffic PS",
    "Kengeri Traffic PS",
    "Kumaraswamy Layout Traffic PS",
    "Madivala Traffic PS",
    "Magadi Road Traffic PS",
    "Mahadevapura Traffic PS",
    "Malleshwaram Traffic PS",
    "Mico Layout Traffic PS",
    "Peenya Traffic PS",
    "Pulakeshinagar Traffic PS",
    "R.T.Nagar Traffic PS",
    "Rajajinagar Traffic PS",
    "Sadashivanagar Traffic PS",
    "Shivajinagar Traffic PS",
    "Thalaghattapura Traffic PS",
    "Upparpet Traffic PS",
    "V V Puram Traffic PS",
    "Vijayanagar Traffic PS",
    "Whitefield Traffic PS",
    "Wilsongarden Traffic PS",
    "Yelahanka Traffic PS",
    "Yeshwanthapura Traffic PS",
    "Basavanagudi Women PS",
    "Bagalur PS",
    "Electronic City PS",
    "H.A.L. PS",
    "Mahalakshmipuram PS",
    "Pulakeshinagar PS",
    "S.J. Park PS",
    "Shivajinagar PS",
    "South CEN Crime PS",
    "Srirampura PS",
    "Subramanyapura PS",
    "Thalaghattapura PS",
    "Vyalikaval PS",
    "Whitefield CEN Crime PS",
    "Wilsongarden PS",
    "Yelahanka PS",
    "North CEN Crime PS"
]);


// ==========================================================
// RISK LOCATION PIN
// ==========================================================

function createRiskIcon(color) {
    return L.divIcon({
        className: "custom-risk-pin",

        html: `
            <div style="
                width: 34px;
                height: 42px;
                position: relative;
            ">
                <div style="
                    width: 28px;
                    height: 28px;
                    background: ${color};
                    border: 3px solid white;
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    position: absolute;
                    left: 3px;
                    top: 2px;
                    box-shadow: 0 3px 10px rgba(0,0,0,0.35);
                ">
                    <div style="
                        width: 8px;
                        height: 8px;
                        background: white;
                        border-radius: 50%;
                        position: absolute;
                        left: 7px;
                        top: 7px;
                    "></div>
                </div>
            </div>
        `,

        iconSize: [34, 42],
        iconAnchor: [17, 42],
        popupAnchor: [0, -42]
    });
}


// ==========================================================
// MAP CONTROLLER
// ==========================================================

function MapController({ spots }) {

    const map = useMap();

    useEffect(() => {

        if (!spots || spots.length === 0) {
            return;
        }

        const validPoints = spots
            .map((spot) => {

                const lat = Number(
                    spot?.coordinates?.lat
                );

                const lng = Number(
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

        if (validPoints.length === 0) {
            return;
        }

        if (validPoints.length === 1) {

            map.flyTo(
                validPoints[0],
                14,
                {
                    duration: 1
                }
            );

            return;
        }

        map.fitBounds(
            validPoints,
            {
                padding: [50, 50],
                maxZoom: 14,
                animate: true
            }
        );

    }, [spots, map]);

    return null;
}


// ==========================================================
// MAIN COMPONENT
// ==========================================================

export default function AIPredictionMap() {

    const [predictions, setPredictions] =
        useState([]);

    const [stations, setStations] =
        useState([]);

    const [selectedStation, setSelectedStation] =
        useState("");

    const [stationSearch, setStationSearch] =
        useState("");

    const [stationDropdownOpen, setStationDropdownOpen] =
        useState(false);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState(null);


    // ======================================================
    // LOAD PREDICTIONS + POLICE STATIONS
    // ======================================================

    useEffect(() => {

        let mounted = true;

        const loadData = async () => {

            try {

                setLoading(true);
                setError(null);

                const [
                    predictionResponse,
                    stationResponse
                ] = await Promise.all([
                    api.get("/predict-all"),
                    api.get("/police-stations")
                ]);


                if (!mounted) {
                    return;
                }


                // ------------------------------------------------
                // Predictions
                // ------------------------------------------------

                if (
                    Array.isArray(
                        predictionResponse.data
                    )
                ) {

                    setPredictions(
                        predictionResponse.data
                    );

                } else {

                    setPredictions([]);

                }


                // ------------------------------------------------
                // Police stations
                // ------------------------------------------------

                if (
                    Array.isArray(
                        stationResponse.data?.stations
                    )
                ) {

                    setStations(
                        stationResponse.data.stations
                    );

                } else {

                    setStations([]);

                }

            } catch (err) {

                console.error(
                    "AI prediction map error:",
                    err
                );

                if (mounted) {

                    setError(
                        err.response?.data?.error ||
                        "Unable to load AI prediction map."
                    );

                }

            } finally {

                if (mounted) {
                    setLoading(false);
                }

            }

        };

        loadData();

        return () => {
            mounted = false;
        };

    }, []);


    // ======================================================
    // CLEAN / FILTER POLICE STATIONS
    // ======================================================

    const availableStations = useMemo(() => {

        const normalizedStations = stations
            .map((station) => {

                if (typeof station === "string") {
                    return station.trim();
                }

                if (
                    station &&
                    typeof station === "object"
                ) {

                    return (
                        station.UnitName ||
                        station.name ||
                        station.police_station ||
                        station.station_name ||
                        ""
                    ).trim();

                }

                return "";
            })
            .filter(Boolean);

        return [
            ...new Set(
                normalizedStations.filter(
                    (station) =>
                        !EXCLUDED_STATIONS.has(station)
                )
            )
        ].sort((a, b) =>
            a.localeCompare(b)
        );

    }, [stations]);


    // ======================================================
    // SEARCH POLICE STATIONS
    // ======================================================

    const filteredStations = useMemo(() => {

        const search = stationSearch
            .trim()
            .toLowerCase();

        if (!search) {
            return availableStations;
        }

        return availableStations.filter(
            (station) =>
                station
                    .toLowerCase()
                    .includes(search)
        );

    }, [
        availableStations,
        stationSearch
    ]);


    // ======================================================
    // VALID PREDICTIONS
    // LOW = 0
    // MEDIUM = 1
    // HIGH = 2
    // ======================================================

    const validPredictedSpots = useMemo(() => {

        return predictions.filter((spot) => {

            const risk = Number(
                spot?.risk_level
            );

            const lat = Number(
                spot?.coordinates?.lat
            );

            const lng = Number(
                spot?.coordinates?.lng
            );

            return (
                (risk === 0 ||
                    risk === 1 ||
                    risk === 2) &&
                Number.isFinite(lat) &&
                Number.isFinite(lng)
            );

        });

    }, [predictions]);


    // ======================================================
    // FILTER BY SELECTED POLICE STATION
    // ======================================================

    const displayedSpots = useMemo(() => {

        if (!selectedStation) {
            return validPredictedSpots;
        }

        return validPredictedSpots.filter(
            (spot) =>
                String(
                    spot?.police_station || ""
                ).trim() ===
                selectedStation.trim()
        );

    }, [
        validPredictedSpots,
        selectedStation
    ]);


    // ======================================================
    // RISK COUNTS
    // ======================================================

    const highRiskCount = useMemo(() => {

        return displayedSpots.filter(
            (spot) =>
                Number(spot?.risk_level) === 2
        ).length;

    }, [displayedSpots]);


    const mediumRiskCount = useMemo(() => {

        return displayedSpots.filter(
            (spot) =>
                Number(spot?.risk_level) === 1
        ).length;

    }, [displayedSpots]);


    const lowRiskCount = useMemo(() => {

        return displayedSpots.filter(
            (spot) =>
                Number(spot?.risk_level) === 0
        ).length;

    }, [displayedSpots]);


    // ======================================================
    // SELECT POLICE STATION
    // ======================================================

    const handleStationSelect = (station) => {

        setSelectedStation(station);

        setStationSearch("");

        setStationDropdownOpen(false);

    };


    // ======================================================
    // CLEAR POLICE STATION
    // ======================================================

    const clearStation = () => {

        setSelectedStation("");

        setStationSearch("");

        setStationDropdownOpen(false);

    };


    // ======================================================
    // SPREAD OVERLAPPING MARKERS
    //
    // IMPORTANT:
    // Original coordinates are NOT changed in the data.
    // This only changes visual marker positions so that
    // multiple grids at the same coordinates can be seen.
    // ======================================================

    const displayPositions = useMemo(() => {

        const groups = {};

        displayedSpots.forEach(
            (spot, index) => {

                const lat = Number(
                    spot?.coordinates?.lat
                );

                const lng = Number(
                    spot?.coordinates?.lng
                );

                if (
                    !Number.isFinite(lat) ||
                    !Number.isFinite(lng)
                ) {
                    return;
                }

                const key =
                    `${lat.toFixed(6)}_${lng.toFixed(6)}`;

                if (!groups[key]) {
                    groups[key] = [];
                }

                groups[key].push(index);

            }
        );


        const positions = new Array(
            displayedSpots.length
        );


        Object.values(groups).forEach(
            (indexes) => {

                if (indexes.length === 1) {

                    const index = indexes[0];

                    const spot =
                        displayedSpots[index];

                    positions[index] = [
                        Number(
                            spot.coordinates.lat
                        ),
                        Number(
                            spot.coordinates.lng
                        )
                    ];

                    return;
                }


                const radius = 0.00018;

                indexes.forEach(
                    (index, positionIndex) => {

                        const spot =
                            displayedSpots[index];

                        const lat = Number(
                            spot.coordinates.lat
                        );

                        const lng = Number(
                            spot.coordinates.lng
                        );


                        const angle =
                            (
                                2 *
                                Math.PI *
                                positionIndex
                            ) /
                            indexes.length;


                        positions[index] = [
                            lat +
                            Math.sin(angle) *
                            radius,

                            lng +
                            Math.cos(angle) *
                            radius
                        ];

                    }
                );

            }
        );


        return positions;

    }, [displayedSpots]);


    // ======================================================
    // LOADING STATE
    // ======================================================

    if (loading) {

        return (
            <div className="flex items-center justify-center min-h-[500px]">

                <div className="text-center">

                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4" />

                    <p className="text-slate-600">
                        Loading AI predicted hotspots...
                    </p>

                </div>

            </div>
        );

    }


    // ======================================================
    // ERROR STATE
    // ======================================================

    if (error) {

        return (
            <div className="flex items-center justify-center min-h-[400px]">

                <div className="text-center bg-red-50 border border-red-200 rounded-xl p-6">

                    <p className="text-red-600 font-semibold mb-2">
                        Unable to load prediction map
                    </p>

                    <p className="text-red-500 text-sm">
                        {error}
                    </p>

                </div>

            </div>
        );

    }


    // ======================================================
    // MAIN UI
    // ======================================================

    return (

        <div className="ai-prediction-layout">


            {/* =================================================
                LEFT:
                POLICE STATION SEARCH + SUMMARY
            ================================================= */}

            <aside className="ai-prediction-sidebar">


                {/* SEARCH CARD */}

                <div className="ai-prediction-search-card">

                    <div className="ai-prediction-search-title">

                        View Hotspots by Police Station

                    </div>


                    <div className="ai-prediction-search-input-wrap">

                        <FiSearch
                            className="ai-prediction-search-icon"
                            size={18}
                        />


                        <input
                            type="text"

                            value={
                                stationDropdownOpen
                                    ? stationSearch
                                    : selectedStation
                            }

                            placeholder="Search police station..."

                            onFocus={() => {

                                setStationSearch("");

                                setStationDropdownOpen(true);

                            }}

                            onChange={(e) => {

                                setStationSearch(
                                    e.target.value
                                );

                                setStationDropdownOpen(
                                    true
                                );

                            }}

                            className="ai-prediction-search-input"
                        />


                        {selectedStation && (

                            <button
                                type="button"

                                onClick={
                                    clearStation
                                }

                                className="ai-prediction-clear"

                                aria-label="Clear selected station"
                            >

                                <FiX size={16} />

                            </button>

                        )}


                        <FiChevronDown
                            className={`ai-prediction-chevron ${
                                stationDropdownOpen
                                    ? "open"
                                    : ""
                            }`}

                            size={18}
                        />

                    </div>


                    {/* STATION DROPDOWN */}

                    {stationDropdownOpen && (

                        <div className="ai-prediction-station-list">

                            {filteredStations.length > 0 ? (

                                filteredStations.map(
                                    (station) => (

                                        <button
                                            key={station}

                                            type="button"

                                            onClick={() =>
                                                handleStationSelect(
                                                    station
                                                )
                                            }

                                            className="ai-prediction-station-option"
                                        >

                                            <span>
                                                🚔
                                            </span>

                                            {station}

                                        </button>

                                    )
                                )

                            ) : (

                                <div className="ai-prediction-no-stations">

                                    No police stations found.

                                </div>

                            )}

                        </div>

                    )}

                </div>


                {/* SUMMARY CARD */}

                <div className="ai-prediction-summary-card">

                    <div className="ai-prediction-summary-label">

                        {selectedStation
                            ? "Showing hotspots for"
                            : "Showing all Bengaluru predicted hotspots"}

                    </div>


                    {selectedStation && (

                        <div className="ai-prediction-selected-station">

                            {selectedStation}

                        </div>

                    )}


                    <div className="ai-prediction-risk-counts">

                        <span className="risk-high">

                            {highRiskCount} high-risk

                        </span>


                        <span className="risk-separator">
                            •
                        </span>


                        <span className="risk-medium">

                            {mediumRiskCount} medium-risk

                        </span>


                        <span className="risk-separator">
                            •
                        </span>


                        <span className="risk-low">

                            {lowRiskCount} low-risk

                        </span>

                    </div>


                    <div className="ai-prediction-total">

                        {displayedSpots.length}
                        {" "}
                        total predicted spots

                    </div>

                </div>


                {/* INFORMATION NOTE */}

                <div className="ai-prediction-map-note">

                    <span className="ai-prediction-note-dot" />

                    Select a police station to view its
                    Low, Medium and High risk locations.

                </div>

            </aside>



            {/* =================================================
                RIGHT:
                MAP
            ================================================= */}

            <div className="ai-prediction-map">

                <MapContainer

                    center={[
                        12.9716,
                        77.5946
                    ]}

                    zoom={11}

                    scrollWheelZoom={true}

                    style={{
                        height: "650px",
                        width: "100%"
                    }}

                >


                    <TileLayer

                        attribution="&copy; OpenStreetMap contributors"

                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

                    />


                    {/* AUTO ZOOM */}

                    <MapController
                        spots={displayedSpots}
                    />


                    {/* =================================================
                        MARKERS
                    ================================================= */}

                    {displayedSpots.map(
                        (spot, index) => {


                            const originalLat =
                                Number(
                                    spot?.coordinates?.lat
                                );


                            const originalLng =
                                Number(
                                    spot?.coordinates?.lng
                                );


                            const displayPosition =
                                displayPositions[index] ||
                                [
                                    originalLat,
                                    originalLng
                                ];


                            const risk =
                                Number(
                                    spot?.risk_level
                                );


                            // ------------------------------------------------
                            // MARKER COLOR
                            // ------------------------------------------------

                            const markerColor =
                                risk === 2
                                    ? "#ef4444"
                                    : risk === 1
                                        ? "#f59e0b"
                                        : "#22c55e";


                            // ------------------------------------------------
                            // RISK NAME
                            // ------------------------------------------------

                            const riskText =
                                risk === 2
                                    ? "High"
                                    : risk === 1
                                        ? "Medium"
                                        : "Low";


                            return (

                                <Marker

                                    key={
                                        spot?.grid_id ||
                                        `${spot?.police_station}-${index}`
                                    }

                                    position={
                                        displayPosition
                                    }

                                    icon={
                                        createRiskIcon(
                                            markerColor
                                        )
                                    }

                                >

                                    <Popup>

                                        <div
                                            className="
                                                text-sm
                                                min-w-[210px]
                                            "
                                        >

                                            <div
                                                className="
                                                    font-bold
                                                    mb-2
                                                "

                                                style={{
                                                    color:
                                                        markerColor
                                                }}
                                            >

                                                AI Predicted Hotspot

                                            </div>


                                            <div>

                                                <b>
                                                    Area:
                                                </b>{" "}

                                                {spot.area_name ||
                                                    "Unknown"}

                                            </div>


                                            <div>

                                                <b>
                                                    Police Station:
                                                </b>{" "}

                                                {spot.police_station ||
                                                    "Unknown"}

                                            </div>


                                            <div>

                                                <b>
                                                    Grid ID:
                                                </b>{" "}

                                                {spot.grid_id ||
                                                    "Unknown"}

                                            </div>


                                            <div>

                                                <b>
                                                    Risk:
                                                </b>{" "}

                                                <span
                                                    style={{
                                                        color:
                                                            markerColor,
                                                        fontWeight:
                                                            "600"
                                                    }}
                                                >

                                                    {riskText}

                                                </span>

                                            </div>


                                            <div
                                                className="
                                                    mt-1
                                                    text-xs
                                                    text-slate-500
                                                "
                                            >

                                                <b>
                                                    Location:
                                                </b>{" "}


                                                {Number.isFinite(
                                                    originalLat
                                                )
                                                    ? originalLat.toFixed(
                                                        6
                                                    )
                                                    : "N/A"}


                                                ,{" "}


                                                {Number.isFinite(
                                                    originalLng
                                                )
                                                    ? originalLng.toFixed(
                                                        6
                                                    )
                                                    : "N/A"}

                                            </div>

                                        </div>

                                    </Popup>

                                </Marker>

                            );

                        }
                    )}

                </MapContainer>

            </div>

        </div>

    );

}