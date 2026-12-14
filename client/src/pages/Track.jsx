// Public page: applicants check their application status by number.
import { Form, Link, useLoaderData, useNavigation } from "react-router-dom";
import customFetch from "../../utils/customFetch";
import { errorMessage, formatDate, formatDateTime, formatPeso } from "../../utils/format";
import { StatusBadge } from "../components";

export const loader = async ({ request }) => {
    const params = new URL(request.url).searchParams;
    const no = params.get("no")?.trim() || "";
    const lastName = params.get("lastName")?.trim() || "";
    if (!no || !lastName) return { no, lastName };
    try {
        const { data } = await customFetch.get(`/track/${encodeURIComponent(no)}`, {
            params: { lastName },
        });
        return { no, lastName, result: data };
    } catch (error) {
        return { no, lastName, error: errorMessage(error) };
    }
};

const Track = () => {
    const { no, lastName, result, error } = useLoaderData();
    const navigation = useNavigation();

    return (
        <div className="min-h-screen bg-slate-50 p-4">
            <div className="mx-auto max-w-xl space-y-4 pt-10">
                <div className="text-center">
                    <h1 className="text-2xl font-semibold text-slate-800">Track your Building Permit</h1>
                    <p className="text-sm text-slate-500">Enter the application number on your claim stub and the owner's last name.</p>
                </div>
                <Form className="flex flex-col gap-2 sm:flex-row">
                    <input
                        name="no"
                        defaultValue={no}
                        placeholder="APP-2026-00001"
                        required
                        aria-label="Application number"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-slate-500 focus:outline-none"
                    />
                    <input
                        name="lastName"
                        defaultValue={lastName}
                        placeholder="Owner's last name"
                        required
                        aria-label="Owner's last name"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <button className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                        {navigation.state === "loading" ? "Checking..." : "Check"}
                    </button>
                </Form>

                {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

                {result && (
                    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="font-semibold text-slate-800">{result.applicationNo}</div>
                                <div className="text-sm text-slate-600">{result.projectTitle}</div>
                                <div className="text-xs text-slate-400">Filed {formatDate(result.dateFiled)}</div>
                            </div>
                            <StatusBadge status={result.status} label={result.statusLabel} />
                        </div>

                        {result.permitNo && (
                            <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
                                Building Permit No. {result.permitNo}
                                {result.status === "issued" && " — ready for release at the OBO."}
                            </p>
                        )}
                        {result.totalFees != null && (
                            <p className="rounded-md bg-orange-50 p-3 text-sm text-orange-800">
                                Assessed fees: {formatPeso(result.totalFees)}. Please pay at the Treasurer's Office.
                            </p>
                        )}
                        {result.status === "for_compliance" && result.deficiencies.length > 0 && (
                            <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                                <div className="mb-1 font-medium">Items to comply with:</div>
                                <ul className="list-disc space-y-1 pl-5">
                                    {result.deficiencies.map((d) => (
                                        <li key={d.label}>
                                            <span className="font-medium">{d.label}:</span> {d.remarks}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <ol className="space-y-2 border-l border-slate-200 pl-4 text-sm">
                            {[...result.history].reverse().map((h, i) => (
                                <li key={i}>
                                    <div className="text-slate-800">{h.action}</div>
                                    <div className="text-xs text-slate-400">{formatDateTime(h.at)}</div>
                                </li>
                            ))}
                        </ol>
                    </div>
                )}

                <p className="text-center text-sm">
                    <Link to="/login" className="text-slate-500 hover:underline">
                        Staff sign in
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Track;
