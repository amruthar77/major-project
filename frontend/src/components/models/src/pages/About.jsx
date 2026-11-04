import DashboardLayout from "../layouts/DashboardLayout";
import hero from "../assets/portal/bengaluru-hero.jpg";
import emblem from "../assets/portal/karnataka-emblem.png";
import { FiShield, FiUsers, FiMapPin, FiActivity, FiTrendingUp } from "react-icons/fi";

export default function About() {
    return (
        <DashboardLayout>
            <div className="about-page">

                {/* PROJECT TITLE */}
                <section
                    className="about-hero"
                    style={{
  backgroundImage: "none",
  backgroundColor: "#eef6ff"
}}
                >
                    <div>
                        <span className="portal-kicker">
                            ABOUT THE ACADEMIC PROJECT
                        </span>

                        <h1>
                            AI-Based Predictive Crime Analysis & Hotspot Detection System
                        </h1>

                        <p>
                            Smart-city crime intelligence designed to help police
                            understand spatial and temporal patterns, identify risk
                            areas and plan patrol response using data-driven methods.
                        </p>
                    </div>
                </section>


                {/* PROJECT VISION */}
                <section className="about-visual-grid">

                    <div className="about-vision-image">
                        <img
    src="/portal/police-market.webp"
    alt="Police officer and citizens in an urban market"
/>
                    </div>

                    <div className="about-vision-content">
                        <span className="portal-kicker">
                            PROJECT VISION
                        </span>

                        <h2>
                            Safer communities through better information
                        </h2>

                        <p>
                            The platform is designed around three connected layers:
                            analysis, response and community signals. Police can inspect
                            predicted risk areas, plan patrol routes and review validated
                            citizen reports while administrators can monitor system-wide
                            intelligence.
                        </p>

                        <div className="about-tags">
                            <span>Spatial Analysis</span>
                            <span>Temporal Analysis</span>
                            <span>AI Models</span>
                            <span>Patrol Planning</span>
                            <span>Citizen Reports</span>
                        </div>
                    </div>

                </section>


                {/* WHY THIS SYSTEM MATTERS */}
                <section className="about-intro">

                    <div className="about-emblem-card">
                        <img
                            src={emblem}
                            alt="Karnataka emblem"
                        />
                    </div>

                    <div>
                        <span className="portal-kicker">
                            WHY THIS SYSTEM MATTERS
                        </span>

                        <h2>
                            From crime data to actionable intelligence
                        </h2>

                        <p>
                            The project brings together historical crime records,
                            spatial relationships, temporal patterns, AI-based risk
                            analysis, citizen reports and patrol-route optimization
                            in one operational platform.
                        </p>

                        <p>
                            It is intended as an academic demonstration of how
                            technology can support police planning and improve
                            visibility of community safety signals.
                        </p>
                    </div>

                </section>


                {/* KEY FEATURES */}
                <section className="about-cards">

                    {[
                        [
                            FiShield,
                            "Supports Police",
                            "Helps officers view station-specific risk, identify hotspots and use patrol planning tools."
                        ],
                        [
                            FiUsers,
                            "Benefits Citizens",
                            "Provides a structured channel for reporting incidents and tracking submitted reports."
                        ],
                        [
                            FiMapPin,
                            "Spatial Intelligence",
                            "Maps risk at grid level so patterns can be viewed geographically."
                        ],
                        [
                            FiActivity,
                            "AI-Assisted Analysis",
                            "Combines temporal, spatial and crime-intensity analysis to support decision making."
                        ],
                        [
                            FiTrendingUp,
                            "Smart-City Readiness",
                            "Provides a foundation for extending crime intelligence across Karnataka smart cities."
                        ],
                    ].map(([Icon, title, text]) => (
                        <article
                            key={title}
                            className="about-card"
                        >
                            <span>
                                <Icon />
                            </span>

                            <h3>{title}</h3>

                            <p>{text}</p>
                        </article>
                    ))}

                </section>

            </div>
        </DashboardLayout>
    );
}