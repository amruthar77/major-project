import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import {
    FiHome,
    FiActivity,
    FiMap,
    FiFileText,
    FiX,
    FiShield,
    FiUsers
} from "react-icons/fi";

export default function Sidebar({ isOpen, onClose }) {

    const { user } = useAuth();
    const role = user?.role;

    const links =
        role === "ADMIN"
            ? [
                {
                    to: "/",
                    label: "Dashboard",
                    icon: FiHome
                },
                {
                    to: "/prediction",
                    label: "Crime Analysis",
                    icon: FiActivity
                },
                {
                    to: "/patrol",
                    label: "Patrol Optimization",
                    icon: FiMap
                },
                {
                    to: "/reports",
                    label: "Community Reports",
                    icon: FiFileText
                },
                {
                    to: "/admin-management",
                    label: "Admin Management",
                    icon: FiUsers
                }
            ]
            : [
                {
                    to: "/police",
                    label: "Dashboard",
                    icon: FiHome
                },
                {
                    to: "/prediction",
                    label: "Crime Analysis",
                    icon: FiActivity
                },
                {
                    to: "/patrol",
                    label: "Patrol Optimization",
                    icon: FiMap
                },
                {
                    to: "/reports",
                    label: "Community Reports",
                    icon: FiFileText
                }
            ];

    return (
        <aside
            className={`
                ci-sidebar fixed left-0 top-0 bottom-0 z-[2000]
                w-72 bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-900 text-white shadow-2xl
                transform transition-transform duration-200
                ${isOpen ? "ci-open" : ""}
            `}
        >

            {/* HEADER */}

            <div
                className="
                    flex
                    items-center
                    justify-between
                    px-6
                    py-5
                    border-b
                    border-white/10
                "
            >

                <div className="flex items-center gap-3">

                    <div className="ci-brand-mark">
                        CI
                    </div>

                    <div>

                        <div className="ci-brand-name">
                            Crime Intelligence
                        </div>

                        <div className="ci-brand-subtitle">
                            {role === "ADMIN"
                                ? "Administration"
                                : "Police Operations"}
                        </div>

                    </div>

                </div>

                <button
                    onClick={onClose}
                    className="ci-sidebar-close p-2 rounded-lg hover:bg-white/10"
                    aria-label="Close menu"
                >
                    <FiX size={20} />
                </button>

            </div>


            {/* POLICE STATION */}

            {role === "POLICE" && (

                <div className="ci-station-card mx-4 mt-5 rounded-xl px-4 py-3">

                    <div
                        className="ci-station-label flex items-center gap-2 text-xs"
                    >

                        <FiShield size={14} />

                        Assigned station

                    </div>

                    <div
                        className="ci-station-name mt-1 text-sm font-semibold"
                    >
                        {user?.police_station || "Not assigned"}
                    </div>

                </div>

            )}


            {/* NAVIGATION */}

            <nav
                className="ci-nav px-4 py-5 space-y-2"
            >

                {links.map(
                    ({
                        to,
                        label,
                        icon: Icon
                    }) => (

                        <NavLink
                            key={to}
                            to={to}
                            onClick={onClose}
                            end={
                                to === "/" ||
                                to === "/police"
                            }
                            className={({ isActive }) =>
                                `ci-nav-link
                                flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition
                                ${isActive ? "ci-nav-active" : ""}
                                `
                            }
                        >

                            <Icon size={18} />

                            {label}

                        </NavLink>

                    )
                )}

            </nav>

        </aside>
    );
}