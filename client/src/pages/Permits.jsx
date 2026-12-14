import { Form, Link, useLoaderData, useOutletContext, useSubmit } from "react-router-dom";
import { MdAdd } from "react-icons/md";
import { Card, SelectField, StatusBadge } from "../components";
import customFetch from "../../utils/customFetch";
import { formatDate, hasRole } from "../../utils/format";

export const loader = async ({ request }) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const { data } = await customFetch.get("/permits", { params });
    return { ...data, params };
};

const Permits = () => {
    const { permits, totalPermits, totalPages, currentPage, params } = useLoaderData();
    const { user, options } = useOutletContext();
    const submit = useSubmit();

    const pageLink = (page) => `?${new URLSearchParams({ ...params, page })}`;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold text-slate-800">Building Permit Applications</h1>
                {hasRole(user, "receiving") && (
                    <Link
                        to="new"
                        className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                        <MdAdd className="size-5" /> New application
                    </Link>
                )}
            </div>

            <Card>
                <Form
                    className="mb-4 grid gap-3 sm:grid-cols-[1fr_14rem]"
                    onChange={(e) => submit(e.currentTarget, { replace: true })}
                >
                    <input
                        type="search"
                        name="search"
                        defaultValue={params.search}
                        placeholder="Search application no., permit no., owner, project, barangay..."
                        className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <SelectField
                        name="status"
                        defaultValue={params.status}
                        placeholder="All statuses"
                        options={Object.entries(options.statusLabels)}
                    />
                </Form>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead className="border-b border-slate-200 text-left text-slate-500">
                            <tr>
                                <th className="py-2 pr-3 font-medium">Application no.</th>
                                <th className="py-2 pr-3 font-medium">Owner</th>
                                <th className="py-2 pr-3 font-medium">Project</th>
                                <th className="py-2 pr-3 font-medium">Barangay</th>
                                <th className="py-2 pr-3 font-medium">Filed</th>
                                <th className="py-2 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {permits.map((p) => (
                                <tr key={p._id} className="border-b border-slate-100 hover:bg-slate-50">
                                    <td className="py-2 pr-3">
                                        <Link to={p._id} className="font-medium text-blue-700 hover:underline">
                                            {p.applicationNo}
                                        </Link>
                                        {p.permitNo && <div className="text-xs text-slate-500">{p.permitNo}</div>}
                                    </td>
                                    <td className="py-2 pr-3">{p.ownerName}</td>
                                    <td className="py-2 pr-3">
                                        {p.project.title}
                                        <div className="text-xs text-slate-500">
                                            {p.scopeOfWork} · Group {p.project.occupancyGroup}
                                        </div>
                                    </td>
                                    <td className="py-2 pr-3">{p.location.barangay}</td>
                                    <td className="py-2 pr-3">{formatDate(p.createdAt)}</td>
                                    <td className="py-2">
                                        <StatusBadge status={p.status} label={options.statusLabels[p.status]} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {permits.length === 0 && (
                        <p className="py-6 text-center text-sm text-slate-500">No applications found.</p>
                    )}
                </div>

                <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                    <span>{totalPermits} application(s)</span>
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

export default Permits;
