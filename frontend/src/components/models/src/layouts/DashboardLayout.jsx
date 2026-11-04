import Navbar from "../components/Navbar";

function Footer() {
    return (
        <footer className="gov-footer">
            <div className="gov-footer-grid">
                <section><h3>Disclaimer</h3><p>This portal is an academic project created for research and demonstration purposes. It is not an official Karnataka Government or Police service.</p></section>
                <section><h3>Website Policies</h3><div className="gov-footer-links"><span>Privacy Policy</span><span>Security Policy</span><span>Terms & Conditions</span><span>Accessibility</span><span>Help</span><span>Guidelines</span></div></section>
                <section><h3>System Information</h3><p>Platform: Crime Intelligence</p><p>Location: Bengaluru, Karnataka</p><p>Version: Academic Demo 1.0</p><p>Last Updated: 2026</p></section>
            </div>
            <div className="gov-footer-bottom"><span>Academic Project · Bangalore Institute of Technology</span><span>© 2026 Crime Intelligence System</span><span>Designed for Smart-City Crime Analysis</span></div>
        </footer>
    );
}

export default function DashboardLayout({ children }) {
    return (
        <div className="portal-shell">
            <Navbar />
            <main className="portal-main">{children}</main>
            <Footer />
        </div>
    );
}
