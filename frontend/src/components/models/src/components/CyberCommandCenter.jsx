import { useEffect, useState } from "react";
import { FiActivity, FiCpu, FiMapPin, FiRadio, FiShield } from "react-icons/fi";
import api from "../services/api";

const nodes = [
  [180, 145], [245, 95], [315, 128], [382, 82], [448, 128], [510, 96],
  [235, 190], [300, 170], [370, 205], [445, 175], [515, 210],
  [170, 250], [255, 245], [340, 255], [425, 245], [500, 275], [585, 245],
  [225, 310], [310, 300], [400, 320], [485, 310], [555, 335],
  [275, 370], [360, 355], [445, 375]
];

const links = [
  [0,1],[1,2],[2,3],[3,4],[4,5],[0,6],[1,6],[2,7],[3,7],[3,8],[4,9],[5,10],
  [6,7],[7,8],[8,9],[9,10],[6,11],[6,12],[7,12],[7,13],[8,13],[8,14],[9,14],[9,15],[10,15],[10,16],
  [11,12],[12,13],[13,14],[14,15],[15,16],[11,17],[12,17],[12,18],[13,18],[13,19],[14,19],[14,20],[15,20],[16,21],
  [17,18],[18,19],[19,20],[20,21],[18,22],[19,22],[19,23],[20,24],[22,23],[23,24]
];

const fallbackHotspots = [
  { area: "YPR CENPS", intensity: 18.41 },
  { area: "SOUTH DVN", intensity: 16.10 },
  { area: "Herohalli", intensity: 12.10 }
];

export default function CyberCommandCenter({ stats = {} }) {
  const [hotspots, setHotspots] = useState(fallbackHotspots);
  const [metrics, setMetrics] = useState({
    gcn_val_accuracy: 85.66,
    lstm_val_accuracy: 66.59
  });

  const high = Number(stats.high_risk) || 0;
  const medium = Number(stats.medium_risk) || 0;
  const total = Number(stats.total_grids) || 0;

  useEffect(() => {
    let mounted = true;

    Promise.all([
      api.get("/hawkes-heatmap"),
      api.get("/model-metrics")
    ])
      .then(([hawkesResponse, metricsResponse]) => {
        if (!mounted) return;

        const top = hawkesResponse.data?.top_hotspots;
        if (Array.isArray(top) && top.length) {
          setHotspots(top.slice(0, 3).map(item => ({
            area: item.area || item.grid_id,
            intensity: Number(item.intensity) || 0
          })));
        }

        if (metricsResponse.data?.success) {
          setMetrics(metricsResponse.data);
        }
      })
      .catch((error) => {
        console.warn("Cyber intelligence metrics unavailable:", error);
      });

    return () => { mounted = false; };
  }, []);

  const gcnAccuracy = Number(metrics.gcn_val_accuracy || 0);
  const lstmAccuracy = Number(metrics.lstm_val_accuracy || 0);
  const peakHawkes = hotspots.length
    ? Math.max(...hotspots.map(item => Number(item.intensity) || 0))
    : 0;

  const cards = [
    {
      label: "GCN SPATIAL ENGINE",
      value: `${gcnAccuracy.toFixed(1)}%`,
      note: "VALIDATION ACCURACY",
      icon: FiActivity,
      tone: "cyan"
    },
    {
      label: "LSTM TEMPORAL ENGINE",
      value: `${lstmAccuracy.toFixed(1)}%`,
      note: "VALIDATION ACCURACY",
      icon: FiCpu,
      tone: "violet"
    },
    {
      label: "HAWKES INTENSITY",
      value: peakHawkes ? peakHawkes.toFixed(2) : "—",
      note: "PEAK GRID INTENSITY",
      icon: FiRadio,
      tone: "magenta"
    },
    {
      label: "PATROL OPTIMIZER",
      value: "2",
      note: "VEHICLE ROUTES",
      icon: FiShield,
      tone: "blue"
    }
  ];

  const tags = [
    hotspots[0],
    hotspots[1],
    hotspots[2]
  ];

  return (
    <section className="cyber-command">
      <div className="cyber-command-header">
        <div>
          <div className="cyber-eyebrow"><span className="cyber-dot" /> LIVE INTELLIGENCE NETWORK</div>
          <h2>AI Crime Intelligence Core</h2>
          <p>Spatial relationships, temporal signals and hotspot intensity across Bengaluru grids.</p>
        </div>
        <div className="cyber-header-status">
          <span><FiRadio /> DATA STREAM</span><b>ONLINE</b>
        </div>
      </div>

      <div className="cyber-command-grid">
        <div className="cyber-visual">
          <div className="cyber-ai-label">AI</div>
          <div className="cyber-ring ring-a" />
          <div className="cyber-ring ring-b" />
          <div className="cyber-ring ring-c" />
          <div className="cyber-crosshair" />

          <svg className="cyber-network" viewBox="0 0 680 430" aria-label="AI crime network visualization">
            <defs>
              <linearGradient id="cyberLine" x1="0" x2="1">
                <stop offset="0" stopColor="#28d7ff" stopOpacity=".18" />
                <stop offset=".48" stopColor="#8b7cff" stopOpacity=".9" />
                <stop offset="1" stopColor="#d66dff" stopOpacity=".2" />
              </linearGradient>
              <filter id="cyberGlow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>

            {links.map(([a,b], i) => {
              const [x1,y1] = nodes[a];
              const [x2,y2] = nodes[b];
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="url(#cyberLine)" strokeWidth="1.2" />;
            })}

            {nodes.map(([x,y], i) => (
              <g key={i} filter={i % 5 === 0 ? "url(#cyberGlow)" : undefined}>
                <circle cx={x} cy={y} r={i % 5 === 0 ? 5 : 3} fill={i % 5 === 0 ? "#63e7ff" : "#a99cff"} />
                <circle cx={x} cy={y} r={i % 5 === 0 ? 12 : 7} fill="none" stroke={i % 5 === 0 ? "#35d9ff" : "#7c70e8"} strokeOpacity=".22" />
              </g>
            ))}

            <circle cx="340" cy="218" r="18" fill="#7a63f5" fillOpacity=".14" stroke="#65e9ff" strokeWidth="1.5" />
            <circle cx="340" cy="218" r="5" fill="#f5fbff" />
          </svg>

          <div className="cyber-grid-lines" />

          {tags.map((tag, index) => tag && (
            <div
              key={`${tag.area}-${index}`}
              className={`cyber-map-tag tag-${["one", "two", "three"][index]}`}
            >
              <FiMapPin />
              <span>{String(tag.area).toUpperCase()}</span>
              <b>{Number(tag.intensity).toFixed(2)}</b>
            </div>
          ))}

          <div className="cyber-scanline" />
        </div>

        <div className="cyber-side-panel">
          {cards.map(({ label, value, note, icon: Icon, tone }) => (
            <div key={label} className={`cyber-mini-card ${tone}`}>
              <span>{label}</span>
              <strong>{value}</strong>
              <small><Icon /> {note}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="cyber-footer-strip">
        <span><i /> GRID ANALYSIS <b>{total.toLocaleString()}</b></span>
        <span><i /> HIGH-RISK GRIDS <b>{high.toLocaleString()}</b></span>
        <span><i /> MEDIUM-RISK GRIDS <b>{medium.toLocaleString()}</b></span>
        <span><i /> MODEL PIPELINE <b>ACTIVE</b></span>
      </div>
    </section>
  );
}
