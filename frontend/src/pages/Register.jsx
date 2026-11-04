import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import policeGroup from "../assets/portal/police-group.jpeg";

export default function Register() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);
        try {
            await api.post("/auth/register", {
                name: form.name,
                email: form.email,
                password: form.password
            });

            setSuccess("Account created successfully. Redirecting to sign in...");
            setTimeout(() => navigate("/login"), 1500);
        } catch (error) {
            setError(
                error.response?.data?.error ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="ci-auth-screen ci-register-screen"
            style={{ "--ci-register-image": `url(${policeGroup})` }}
        >
            <div className="ci-register-photo" />
            <div className="ci-register-gradient" />
            <div className="ci-register-waves" />

            <section className="ci-register-card">
                <div className="ci-auth-kicker">CREATE ACCOUNT</div>
                <h1>Create Your Account</h1>
                <p className="ci-auth-subtitle">Sign up to access the Crime Intelligence platform.</p>

                {error && <div className="ci-auth-error">{error}</div>}
                {success && <div className="ci-auth-success">✓&nbsp; {success}</div>}

                <form onSubmit={handleSubmit}>
                    <label>Full Name</label>
                    <div className="ci-field">
                        <span>♙</span>
                        <input name="name" type="text" placeholder="Enter your full name" value={form.name} onChange={handleChange} autoComplete="name" required />
                    </div>

                    <label>Email Address</label>
                    <div className="ci-field">
                        <span>✉</span>
                        <input name="email" type="email" placeholder="Enter your email address" value={form.email} onChange={handleChange} autoComplete="email" required />
                    </div>

                    <label>Password</label>
                    <div className="ci-field">
                        <span>▣</span>
                        <input name="password" type={showPassword ? "text" : "password"} placeholder="Create a password" value={form.password} onChange={handleChange} autoComplete="new-password" required />
                        <button type="button" className="ci-field-action" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "Hide" : "Show"}</button>
                    </div>
                    <small className="ci-password-hint">Minimum 8 characters</small>

                    <label>Confirm Password</label>
                    <div className="ci-field">
                        <span>▣</span>
                        <input name="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="Confirm your password" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" required />
                        <button type="button" className="ci-field-action" onClick={() => setShowConfirmPassword((v) => !v)}>{showConfirmPassword ? "Hide" : "Show"}</button>
                    </div>

                    <button className="ci-login-submit" type="submit" disabled={loading}>
                        {loading ? "Creating account..." : <>Create Account <span>→</span></>}
                    </button>
                </form>

                <div className="ci-register-switch">
                    Already have an account? <button type="button" onClick={() => navigate("/login")}>Sign in</button>
                </div>
            </section>
        </div>
    );
}
