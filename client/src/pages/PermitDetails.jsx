import { Form, Link, redirect, useLoaderData, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { MdEdit, MdPrint } from "react-icons/md";
import {
    Card,
    EvaluationsCard,
    FeesCard,
    HistoryCard,
    RequirementsCard,
    StatusBadge,
    WorkflowActions,
} from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formatDate, formatPeso, formToObject, hasRole } from "../../utils/format";

export const loader = async ({ params }) => {
    const { data } = await customFetch.get(`/permits/${params.id}`);
    return data;
};

export const action = async ({ request, params }) => {
    const formData = await request.formData();
    const { intent, ...data } = formToObject(formData);
    const url = `/permits/${params.id}`;
    try {
        switch (intent) {
            case "requirements":
                await customFetch.put(`${url}/requirements`, data);
                toast.success("Checklist saved");
                break;
            case "evaluation":
                await customFetch.patch(`${url}/evaluations/${data.discipline}`, data);
                toast.success("Evaluation saved");
                break;
            case "fees":
                await customFetch.put(`${url}/fees`, { fees: JSON.parse(data.fees) });
                toast.success("Assessment saved");
                break;
            case "workflow": {
                const { action, ...body } = data;
                await customFetch.post(`${url}/actions/${action}`, body);
                toast.success("Application updated");
                break;
            }
            case "delete":
                await customFetch.delete(url);
                toast.success("Application deleted");
                return redirect("/dashboard/permits");
        }
    } catch (error) {
        toast.error(errorMessage(error));
    }
    return null;
};

const Field = ({ label, children }) => (
    <div>
        <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
        <dd className="text-sm text-slate-800">{children || "—"}</dd>
    </div>
);

const EDITABLE = ["filed", "under_evaluation", "for_compliance"];

const PermitDetails = () => {
    const { permit } = useLoaderData();
    const { user, options } = useOutletContext();
    const { owner, location, project, representative } = permit;
    const professionals = permit.professionals.filter((p) => p.name);

    const canEdit = EDITABLE.includes(permit.status) && hasRole(user, "receiving");
    const showFees = ["for_assessment", "for_payment", "for_approval", "issued", "released"].includes(permit.status);
    const isIssued = ["issued", "released"].includes(permit.status);

    return (
        <div className="space-y-6">
            <Card>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-xl font-semibold text-slate-800">{permit.applicationNo}</h1>
                            <StatusBadge status={permit.status} label={options.statusLabels[permit.status]} />
                        </div>
                        <p className="text-sm text-slate-600">{project.title}</p>
                        {permit.permitNo && (
                            <p className="mt-1 text-sm font-medium text-green-700">
                                Building Permit No. {permit.permitNo} · issued {formatDate(permit.dateIssued)}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                        {canEdit && (
                            <Link to="edit" className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50">
                                <MdEdit /> Edit
                            </Link>
                        )}
                        {permit.fees.length > 0 && (
                            <a
                                href={`/print/payment/${permit._id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                            >
                                <MdPrint /> Order of Payment
                            </a>
                        )}
                        {isIssued && (
                            <a
                                href={`/print/permit/${permit._id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                            >
                                <MdPrint /> Building Permit
                            </a>
                        )}
                        {hasRole(user) && !isIssued && (
                            <Form
                                method="post"
                                onSubmit={(e) => {
                                    if (!confirm(`Delete ${permit.applicationNo}? This cannot be undone.`)) e.preventDefault();
                                }}
                            >
                                <button name="intent" value="delete" className="rounded-md px-3 py-1.5 text-red-600 hover:bg-red-50">
                                    Delete
                                </button>
                            </Form>
                        )}
                    </div>
                </div>
                <div className="mt-4 border-t border-slate-100 pt-4">
                    <WorkflowActions workflow={options.workflow} permit={permit} user={user} />
                </div>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
                <div className="min-w-0 space-y-6">
                    <Card title="Application Details">
                        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <Field label="Owner">{permit.ownerName}</Field>
                            <Field label="TIN">{owner.tin}</Field>
                            <Field label="Form of ownership">{owner.formOfOwnership}</Field>
                            <Field label="Contact">{[owner.contactNo, owner.email].filter(Boolean).join(" · ")}</Field>
                            <Field label="Owner address">{owner.address}</Field>
                            <Field label="Representative">{representative?.name}</Field>
                            <Field label="Location">
                                {[
                                    location.lotNo && `Lot ${location.lotNo}`,
                                    location.blkNo && `Blk ${location.blkNo}`,
                                    location.street,
                                    `Brgy. ${location.barangay}`,
                                    location.city,
                                    location.province,
                                ]
                                    .filter(Boolean)
                                    .join(", ")}
                            </Field>
                            <Field label="TCT / Tax Dec.">
                                {[location.tctNo, location.taxDecNo].filter(Boolean).join(" / ")}
                            </Field>
                            <Field label="Application">
                                {permit.applicationType} · {permit.scopeOfWork}
                                {permit.scopeOthers && ` (${permit.scopeOthers})`}
                            </Field>
                            <Field label="Occupancy">
                                {options.occupancyGroups[project.occupancyGroup]}
                                {project.occupancyClassified && ` — ${project.occupancyClassified}`}
                            </Field>
                            <Field label="Storeys / Units">
                                {[project.numberOfStoreys, project.numberOfUnits].map((v) => v ?? "—").join(" / ")}
                            </Field>
                            <Field label="Lot / Floor area">
                                {project.lotArea ?? "—"} / {project.totalFloorArea ?? "—"} sq.m
                            </Field>
                            <Field label="Estimated cost">
                                {project.estimatedCost != null && formatPeso(project.estimatedCost)}
                            </Field>
                            <Field label="Construction period">
                                {[formatDate(project.proposedStart), formatDate(project.expectedCompletion)]
                                    .filter(Boolean)
                                    .join(" to ")}
                            </Field>
                        </dl>
                        {professionals.length > 0 && (
                            <div className="mt-5 border-t border-slate-100 pt-4">
                                <h3 className="mb-2 text-sm font-semibold text-slate-700">Design Professionals</h3>
                                <ul className="grid gap-1 text-sm sm:grid-cols-2">
                                    {professionals.map((p) => (
                                        <li key={p.code}>
                                            <span className="text-slate-500">
                                                {options.professionals.find((o) => o.code === p.code)?.label}:
                                            </span>{" "}
                                            {p.name}
                                            {p.prcNo && <span className="text-slate-500"> · PRC {p.prcNo}</span>}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </Card>

                    <RequirementsCard permit={permit} editable={canEdit} />
                    <EvaluationsCard
                        permit={permit}
                        editable={permit.status === "under_evaluation" && hasRole(user, "evaluator", "building_official")}
                    />
                    {showFees && (
                        <FeesCard
                            key={permit.updatedAt}
                            permit={permit}
                            presets={options.feePresets}
                            editable={permit.status === "for_assessment" && hasRole(user, "assessor")}
                        />
                    )}
                </div>
                <div>
                    <HistoryCard permit={permit} statusLabels={options.statusLabels} />
                </div>
            </div>
        </div>
    );
};

export default PermitDetails;
