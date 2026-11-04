import { FiHome, FiLogOut, FiSearch, FiUser } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import emblem from "../assets/portal/karnataka-emblem.png";
import vidhanaSoudha from "../assets/portal/vidhana-soudha-silhouette.png";

const roleLabel = {
    ADMIN: "Administrator",
    POLICE: "Police Officer",
    CITIZEN: "Citizen",
};

export default function Navbar() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const role = user?.role || "CITIZEN";
    const displayName =
        user?.name ||
        user?.full_name ||
        user?.fullName ||
        user?.username ||
        roleLabel[role];

    const go = (path) => navigate(path);

    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const homePath =
        role === "ADMIN"
            ? "/"
            : role === "POLICE"
                ? "/police"
                : "/citizen";

    return (
        <>
            <header className="gov-header">
                <img
                    className="gov-vidhana"
                    src={vidhanaSoudha}
                    alt=""
                    aria-hidden="true"
                />

                <div
                    className="gov-brand"
                    onClick={() => go(homePath)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                            go(homePath);
                        }
                    }}
                >
                    <img src={emblem} alt="Karnataka emblem" />
                    <div>
                        <div className="gov-brand-kannada">
                            ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್
                        </div>
                        <h1>Karnataka State Police</h1>
                        <span>Government of Karnataka</span>
                    </div>
                </div>

                <div className="gov-utility">
                    <span className="gov-user">
                        <FiUser /> {displayName}
                    </span>

                    <button className="gov-logout" onClick={handleLogout}>
                        <FiLogOut /> Logout
                    </button>
                </div>
            </header>

            <nav className="gov-nav">
                <button
                    className="gov-home"
                    onClick={() => go(homePath)}
                    aria-label="Home"
                >
                    <FiHome />
                </button>

                {(role === "ADMIN" || role === "POLICE") && (
                    <div className="gov-nav-item">
                        <button
                            type="button"
                            onClick={() => go("/prediction")}
                        >
                            Crime Analysis
                        </button>
                    </div>
                )}

                {(role === "ADMIN" || role === "POLICE") && (
                    <div className="gov-nav-item">
                        <button
                            type="button"
                            onClick={() => go("/patrol")}
                        >
                            Patrol Optimization
                        </button>
                    </div>
                )}

                <div className="gov-nav-item">
                    <button
                        type="button"
                        onClick={() =>
                            go(
                                role === "CITIZEN"
                                    ? "/citizen-report"
                                    : "/reports"
                            )
                        }
                    >
                        Citizen Reports
                    </button>
                </div>

                {(role === "ADMIN" || role === "POLICE") && (
                    <div className="gov-nav-item">
                        <button
                            type="button"
                            onClick={() =>
                                go(
                                    role === "ADMIN"
                                        ? "/admin-management"
                                        : "/police"
                                )
                            }
                        >
                            Administration
                        </button>
                    </div>
                )}

                <div className="gov-nav-item">
                    <button
                        type="button"
                        onClick={() => go("/about")}
                    >
                        About Us
                    </button>
                </div>

                {/* <button className="gov-search" aria-label="Search">
                    <FiSearch />
                </button> */}
            </nav>
        </>
    );
}
