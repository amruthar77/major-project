import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  useMap
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";

function FitMap({ hotspots }) {
  const map = useMap();

  useEffect(() => {
    if (!hotspots || hotspots.length === 0) return;

    const points = hotspots
      .filter(
        (p) =>
          Number.isFinite(Number(p.lat)) &&
          Number.isFinite(Number(p.lng))
      )
      .map((p) => [
        Number(p.lat),
        Number(p.lng)
      ]);

    if (points.length > 0) {
      map.fitBounds(points, {
        padding: [30, 30]
      });
    }
  }, [hotspots, map]);

  return null;
}

function HeatLayer({ hotspots }) {
  const map = useMap();

  useEffect(() => {
    if (!hotspots || hotspots.length === 0) return;

    const points = hotspots
      .filter(
        (p) =>
          Number.isFinite(Number(p.lat)) &&
          Number.isFinite(Number(p.lng))
      )
      .map((p) => [
        Number(p.lat),
        Number(p.lng),
        Math.max(
          0.1,
          Math.min(
            1,
            Number(p.weight) || 0
          )
        )
      ]);

    if (points.length === 0) return;

    const heatLayer = L.heatLayer(points, {
      radius: 30,
      blur: 25,
      maxZoom: 12,
      minOpacity: 0.35,
      max: 1,
      gradient: {
        0.2: "#FFE66D",
        0.45: "#FF9F43",
        0.7: "#EF553B",
        1.0: "#D90429"
      }
    });

    heatLayer.addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [hotspots, map]);

  return null;
}

export default function SmartCitiesHeatmap() {
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:5000/smart-city-hotspots")
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            "Failed to load hotspot data"
          );
        }

        return response.json();
      })
      .then((data) => {
        if (!data.success) {
          throw new Error(
            data.error || "API error"
          );
        }

        setHotspots(data.hotspots || []);
      })
      .catch((err) => {
        console.error(
          "Smart City Heatmap Error:",
          err
        );

        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="w-full bg-white rounded-2xl overflow-hidden">

      <div className="p-6">
        <h2 className="text-2xl font-bold text-slate-800">
          Karnataka Smart Cities Crime Hotspots
        </h2>

        <p className="text-slate-500 mt-1">
          FIR-based crime hotspot distribution across Smart Cities
        </p>
      </div>

      {error && (
        <div className="mx-6 mb-4 p-3 bg-red-50 text-red-600 rounded-lg">
          {error}
        </div>
      )}

      <div className="relative h-[600px]">

        {loading && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/70">
            <span className="text-slate-600">
              Loading hotspot data...
            </span>
          </div>
        )}

        <MapContainer
          center={[15.3173, 75.7139]}
          zoom={7}
          minZoom={6}
          style={{
            height: "100%",
            width: "100%"
          }}
        >

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitMap hotspots={hotspots} />

          <HeatLayer hotspots={hotspots} />

        </MapContainer>

        <div className="absolute bottom-5 right-5 z-[1000] bg-slate-900 text-white rounded-lg p-4 text-sm shadow-lg">

          <div className="font-semibold mb-2">
            Crime Density
          </div>

          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full bg-red-600"></span>
            High
          </div>

          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full bg-orange-400"></span>
            Medium
          </div>

          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-300"></span>
            Low
          </div>

        </div>

      </div>

      <div className="p-4 text-sm text-slate-500">
        {hotspots.length.toLocaleString()} FIR locations displayed
      </div>

    </div>
  );
}