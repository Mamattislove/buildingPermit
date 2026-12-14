import { Link, useLoaderData, useOutletContext } from "react-router-dom";
import { Card, StatusBadge } from "../components";
import customFetch from "../../utils/customFetch";
import { formatDateTime, formatPeso } from "../../utils/format";

export const loader = async () => {
    const [{ data }, { data: certStats }] = await Promise.all([
        customFetch.get("/permits/stats"),
        customFetch.get("/certificates/stats"),
    ]);
    return { ...data, certCounts: certStats.counts };
};

// Stage each role usually works on - highlighted on their dashboard
const MY_QUEUE = {
    receiving: ["filed", "for_compliance", "issued"],
    evaluator: ["under_evaluation"],
    assessor: ["for_assessment"],
    cashier: ["for_payment"],
    building_official: ["for_approval"],
};

// Same idea for CFEI / Annual Inspection requests
const MY_CERT_QUEUE = {
    receiving: ["for_correction", "issued"],
    inspector: ["for_inspection"],
    assessor: ["for_assessment"],
    cashier: ["for_payment"],
    building_official: ["for_approval"],
};

const CERT_PIPELINE = ["for_inspection", "for_correction", "for_assessment", "for_payment", "for_approval", "issued"];

const PIPELINE = ["filed", "under_evaluation", "for_compliance", "for_assessment", "for_payment", "for_approval", "issued"];

const Dashboard = () => {
    const { counts, collectedThisYear, issuedThisYear, recent, certCounts } = useLoaderData();
    const { user, options } = useOutletContext();
    const mine = MY_QUEUE[user.role] || [];
    const myCertQueue = MY_CERT_QUEUE[user.role] || [];
    const cert = options.certificate;
    const inProcess = PIPELINE.slice(0, 6).reduce((sum, s) => sum + counts[s], 0);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-xl font-semibold text-slate-800">
                    Good day, {user.fullName || user.username}
                </h1>
                <p className="text-sm text-slate-500">
                    {options.office.name} · {options.office.lgu}
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                    <div className="text-sm text-slate-500">Applications in process</div>
                    <div className="mt-1 text-3xl font-semibold text-slate-800">{inProcess}</div>
                </Card>
                <Card>
                    <div className="text-sm text-slate-500">Permits issued this year</div>
                    <div className="mt-1 text-3xl font-semibold text-slate-800">{issuedThisYear}</div>
                </Card>
                <Card>
                    <div className="text-sm text-slate-500">Fees collected this year</div>
                    <div className="mt-1 text-3xl font-semibold text-slate-800">{formatPeso(collectedThisYear)}</div>
                </Card>
            </div>

            <Card title="Processing Pipeline">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    {PIPELINE.map((status) => (
                        <Link
                            key={status}
                            to={`/dashboard/permits?status=${status}`}
                            className={`rounded-md border p-3 hover:bg-slate-50 ${
                                mine.includes(status) ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
                            }`}
                        >
                            <div className="text-2xl font-semibold text-slate-800">{counts[status]}</div>
                            <div className="text-xs text-slate-500">{options.statusLabels[status]}</div>
                        </Link>
                    ))}
                </div>
                {mine.length > 0 && (
                    <p className="mt-3 text-xs text-slate-500">Outlined stages are your queue.</p>
                )}
            </Card>

            <Card title="Inspections & Certificates">
                <div className="space-y-4">
                    {Object.entries(cert.types).map(([type, t]) => (
                        <div key={type}>
                            <div className="mb-2 text-sm font-medium text-slate-700">{t.label}</div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                                {CERT_PIPELINE.map((status) => (
                                    <Link
                                        key={status}
                                        to={`/dashboard/certificates?type=${type}&status=${status}`}
                                        className={`rounded-md border p-3 hover:bg-slate-50 ${
                                            myCertQueue.includes(status) ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
                                        }`}
                                    >
                                        <div className="text-2xl font-semibold text-slate-800">{certCounts[type][status]}</div>
                                        <div className="text-xs text-slate-500">{cert.statusLabels[status]}</div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                {myCertQueue.length > 0 && (
                    <p className="mt-3 text-xs text-slate-500">Outlined stages are your queue.</p>
                )}
            </Card>

            <Card title="Recently Updated">
                {recent.length === 0 ? (
                    <p className="text-sm text-slate-500">No applications yet.</p>
                ) : (
                    <ul className="divide-y divide-slate-100 text-sm">
                        {recent.map((p) => (
                            <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                <div>
                                    <Link to={`/dashboard/permits/${p._id}`} className="font-medium text-blue-700 hover:underline">
                                        {p.applicationNo}
                                    </Link>{" "}
                                    <span className="text-slate-600">
                                        {p.ownerName} — {p.project.title}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-slate-400">{formatDateTime(p.updatedAt)}</span>
                                    <StatusBadge status={p.status} label={options.statusLabels[p.status]} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </div>
    );
};

export default Dashboard;
