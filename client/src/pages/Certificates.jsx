// CFEI and Certificate of Annual Inspection requests.
import { Form, Link, useLoaderData, useOutletContext, useSubmit } from "react-router-dom";
import { MdAdd } from "react-icons/md";
import { Card, SelectField, StatusBadge } from "../components";
import customFetch from "../../utils/customFetch";
import { formatDate, hasRole } from "../../utils/format";

export const loader = async ({ request }) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const { data } = await customFetch.get("/certificates", { params });
    return { ...data, params };
};

const Certificates = () => {
    const { certificates, totalCertificates, totalPages, currentPage, params } = useLoaderData();
    const { user, options } = useOutletContext();
    const cert = options.certificate;
    const submit = useSubmit();

    const pageLink = (page) => `?${new URLSearchParams({ ...params, page })}`;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold text-slate-800">Inspections & Certificates</h1>
                {hasRole(user, "receiving") && (
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(cert.types).map(([key, t]) => (
                            <Link
                                key={key}
                                to={`new?type=${key}`}
                                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                            >
                                <MdAdd className="size-5" /> New {t.short}
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            <Card>
                <Form
                    className="mb-4 grid gap-3 sm:grid-cols-[1fr_14rem_14rem]"
                    onChange={(e) => submit(e.currentTarget, { replace: true })}
                >
                    <input
                        type="search"
                        name="search"
                        defaultValue={params.search}
                        placeholder="Search request no., certificate no., permit no., owner, building..."
                        className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <SelectField
                        name="type"
                        defaultValue={params.type}
                        placeholder="All certificates"
                        options={Object.entries(cert.types).map(([key, t]) => [key, t.short])}
                    />
                    <SelectField
                        name="status"
                        defaultValue={params.status}
                        placeholder="All statuses"
                        options={Object.entries(cert.statusLabels)}
                    />
                </Form>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead className="border-b border-slate-200 text-left text-slate-500">
                            <tr>
                                <th className="py-2 pr-3 font-medium">Request no.</th>
                                <th className="py-2 pr-3 font-medium">Certificate</th>
                                <th className="py-2 pr-3 font-medium">Owner</th>
                                <th className="py-2 pr-3 font-medium">Building</th>
                                <th className="py-2 pr-3 font-medium">Filed</th>
                                <th className="py-2 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {certificates.map((c) => (
                                <tr key={c._id} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="py-2 pr-3">
                                        <Link to={c._id} className="font-medium text-blue-700 hover:underline">
                                            {c.requestNo}
                                        </Link>
                                        {c.certificateNo && <div className="text-xs text-slate-500">{c.certificateNo}</div>}
                                    </td>
                                    <td className="py-2 pr-3">
                                        {cert.types[c.type].short}
                                        {c.inspectionYear && <span className="text-slate-500"> {c.inspectionYear}</span>}
                                    </td>
                                    <td className="py-2 pr-3">{c.ownerName}</td>
                                    <td className="py-2 pr-3">
                                        {c.building.name}
                                        <div className="text-xs text-slate-500">
                                            Brgy. {c.location.barangay}
                                            {c.buildingPermitNo && ` · ${c.buildingPermitNo}`}
                                        </div>
                                    </td>
                                    <td className="py-2 pr-3">{formatDate(c.createdAt)}</td>
                                    <td className="py-2">
                                        <StatusBadge status={c.status} label={cert.statusLabels[c.status]} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {certificates.length === 0 && (
                        <p className="py-6 text-center text-sm text-slate-500">No requests found.</p>
                    )}
                </div>

                <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                    <span>{totalCertificates} request(s)</span>
                    {totalPages > 1 && (
                        <div className="flex flex-wrap gap-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                <Link
                                    key={page}
                                    to={pageLink(page)}
                                    className={`rounded px-2.5 py-1 ${
                                        page === currentPage ? "bg-slate-900 text-white" : "hover:bg-slate-100"
                                    }`}
                                >
                                    {page}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default Certificates;
