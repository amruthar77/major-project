import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await login(email, password);
            const role = response.user.role;

            if (role === "ADMIN") navigate("/");
            else if (role === "POLICE") navigate("/police");
            else if (role === "CITIZEN") navigate("/citizen");
        } catch (error) {
            setError(
                error.response?.data?.error ||
                "Login failed. Please check your credentials."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="ci-auth-page ci-login-page">
            <div className="ci-auth-backdrop" />
            <div className="ci-auth-overlay" />

            <header className="ci-auth-topbar">
                <div className="ci-ksp-brand">
                    <img src="/portal/karnataka-emblem.png" alt="Karnataka State Police" />
                    <div>
                        <div className="ci-ksp-kannada">ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್</div>
                        <div className="ci-ksp-name">Karnataka State Police</div>
                        <div className="ci-ksp-gov">Government of Karnataka</div>
                    </div>
                </div>

                <div className="ci-project-title">
                    <strong>AI-Based Predictive Crime Analysis &amp;</strong>
                    <strong>Hotspot Detection System</strong>
                    <span>for Smart Indian Cities</span>
                    <div className="ci-title-lines"><i /><i /><i /></div>
                </div>
            </header>

            <main className="ci-auth-main">
                <section className="ci-auth-intro">
                    <div className="ci-intro-kicker">SMART CITY CRIME INTELLIGENCE</div>
                    <h1>
                        Crime Intelligence
                        <span>for Safer Communities</span>
                    </h1>
                    <p>
                        Data-driven insights to identify crime hotspots, optimize patrol
                        planning and strengthen public safety across Bengaluru and Karnataka.
                    </p>

                    <div className="ci-feature-row">
                        <div><b>⌖</b><span>Predict<br />Risk Areas</span></div>
                        <div><b>↗</b><span>Optimize<br />Patrol Routes</span></div>
                        <div><b>♧</b><span>Citizen<br />Reports</span></div>
                        <div><b>⌖</b><span>Data-Driven<br />Policing</span></div>
                    </div>
                </section>

                <section className="ci-auth-card">
                    <div className="ci-auth-eyebrow">SECURE ACCESS</div>
                    <h2>Welcome back</h2>
                    <p className="ci-auth-description">
                        Sign in to access the Crime Intelligence platform.
                    </p>

                    {error && <div className="ci-auth-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <label>Username/Email</label>
                        <div className="ci-input-wrap">
                            <span>♙</span>
                            <input
                                type="text"
                                placeholder="Enter your username"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <label>Password</label>
                        <div className="ci-input-wrap">
                            <span>▣</span>
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                            <button
                                type="button"
                                className="ci-show-password"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>

                        <button className="ci-auth-button" type="submit" disabled={loading}>
                            {loading ? "Signing in..." : <>Sign in <span>→</span></>}
                        </button>
                    </form>

                    <div className="ci-account-switch">
                        <span>Don't have a citizen account?</span>
                        <button type="button" onClick={() => navigate("/register")}>
                            Create account
                        </button>
                    </div>

                    <div className="ci-or"><span>OR</span></div>

                    <div className="ci-role-note">
                        <span>◈</span>
                        Role-based access for police, administrators and citizens
                    </div>

                    <div className="ci-secure-note">🔒 Your session is protected by authenticated role-based access.</div>
                </section>
            </main>
        </div>
    );
}
