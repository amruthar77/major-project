import DashboardLayout from "../layouts/DashboardLayout";
import ReportForm from "../components/community/ReportForm";

export default function CitizenReport() {
    return (
        <DashboardLayout>
            <main className="citizen-report-main p-6 overflow-auto">

                <div className="max-w-5xl mx-auto">

                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-slate-800">
                            Report an Incident
                        </h1>

                        <p className="mt-2 text-slate-500">
                            Submit a safety-related incident to the appropriate
                            authorities.
                        </p>
                    </div>

                    <ReportForm />

                </div>

            </main>
        </DashboardLayout>
    );
}