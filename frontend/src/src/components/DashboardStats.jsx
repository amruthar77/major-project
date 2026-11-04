import {
    FiGrid,
    FiShield,
    FiAlertTriangle,
    FiCheckCircle,
    FiFileText,
} from "react-icons/fi";

export default function DashboardStats({ stats = {}, loading = false }) {
    const value = (number) =>
        loading ? "—" : Number(number || 0).toLocaleString();

    const items = [
        {
            label: "Total Grids",
            value: stats.total_grids,
            icon: FiGrid,
            className: "dashboard-stat-blue",
        },
        {
            label: "Police Stations",
            value: stats.police_stations,
            icon: FiShield,
            className: "dashboard-stat-purple",
        },
        {
            label: "High Risk Locations",
            value: stats.high_risk,
            icon: FiAlertTriangle,
            className: "dashboard-stat-red",
        },
        {
            label: "Medium Risk Locations",
            value: stats.medium_risk,
            icon: FiAlertTriangle,
            className: "dashboard-stat-orange",
        },
        {
            label: "Low Risk Locations",
            value: stats.low_risk,
            icon: FiCheckCircle,
            className: "dashboard-stat-green",
        },
        {
            label: "Citizen Reports",
            value: stats.citizen_reports,
            icon: FiFileText,
            className: "dashboard-stat-cyan",
        },
    ];

    return (
        <section className="dashboard-stats" aria-label="System statistics">
            {items.map(({ label, value: itemValue, icon: Icon, className }) => (
                <article key={label} className={`dashboard-stat ${className}`}>
                    <div className="dashboard-stat-icon">
                        <Icon />
                    </div>
                    <div className="dashboard-stat-content">
                        <strong>{value(itemValue)}</strong>
                        <span>{label}</span>
                        {label === "Citizen Reports" && (
                            <small>Community submissions</small>
                        )}
                    </div>
                </article>
            ))}
        </section>
    );
}
