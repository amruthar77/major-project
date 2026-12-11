import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import emblem from "../assets/portal/karnataka-emblem.png";
import vidhanaSoudha from "../assets/portal/vidhana-soudha-auth.jpg";
import policeLogo from "../assets/logo_project.jpeg";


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
        <div
            className="ci-auth-screen ci-login-screen"
            style={{ "--ci-auth-image": `url(${vidhanaSoudha})` }}
        >
            <div className="ci-login-background" />
            <div className="ci-login-tint" />
            <div className="ci-login-waves" />
            <div className="ci-project-title">
    AI Based Predictive Crime Analysis and Hotspot Detection System
    
</div>
            <div className="ci-login-content">
                <section className="ci-login-left">
                    <div className="ci-ksp-auth-brand">
                        {/* <img src={policeLogo} alt="Karnataka State Police" /> */}
                        <div>
                            {/* <div className="ci-ksp-auth-kannada">ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್</div> */}
                            {/* <div className="ci-ksp-auth-name">GRIDGUARD</div> */}
                            {/* <div className="ci-ksp-auth-gov">Government of Karnataka</div> */}
                        </div>
                    </div>

                    {/* <div className="ci-login-message">
                        <div className="ci-auth-kicker">SMART CITY CRIME INTELLIGENCE</div>
                        <h1>
                            Crime Intelligence
                            <span>for Safer Communities</span>
                        </h1>
                        <p>
                            Data-driven insights to identify crime hotspots,
                            optimize patrol planning and strengthen public safety
                            across Bengaluru and Karnataka.
                        </p>

                        <div className="ci-login-features">
                            <div><b>♢</b><span>Predict<br />Risk Areas</span></div>
                            <div><b>↗</b><span>Optimize<br />Patrol Routes</span></div>
                            <div><b>♧</b><span>Citizen<br />Reports</span></div>
                            <div><b>⌖</b><span>Data-Driven<br />Policing</span></div>
                        </div>
                    </div> */}

                    <div className="ci-login-footer">
                        SMART INDIAN CITIES&nbsp;&nbsp;•&nbsp;&nbsp; SECURE CITIZENS&nbsp;&nbsp;•&nbsp;&nbsp; STRONGER KARNATAKA
                    </div>
                </section>

                <section className="ci-login-card">
                    <div className="ci-auth-kicker">SECURE ACCESS</div>
                    <h2>Welcome</h2>
                    <p className="ci-auth-subtitle">
                        Sign in to access the Crime Intelligence platform.
                    </p>

                    {error && <div className="ci-auth-error">{error}</div>}

                    <form onSubmit={handleSubmit}>
                        <label>Username/Email</label>
                        <div className="ci-field">
                            <span>♙</span>
                            <input
                                type="text"
                                placeholder="Enter your username"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <label>Password</label>
                        <div className="ci-field">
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
                                className="ci-field-action"
                                onClick={() => setShowPassword((v) => !v)}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>

                        <button className="ci-login-submit" type="submit" disabled={loading}>
                            {loading ? "Signing in..." : <>Sign in <span>→</span></>}
                        </button>
                    </form>

                    <div className="ci-login-switch">
                        <span>Don't have an account?</span>
                        <button type="button" onClick={() => navigate("/register")}>Create account</button>
                    </div>

                    
                    <div className="ci-secure-line">
                        🔒&nbsp; Your session is protected by authenticated role-based access.
                    </div>
                </section>
            </div>
        </div>
    );
}
