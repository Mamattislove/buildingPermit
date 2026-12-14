import { useState } from "react";
import { Form, Link, redirect, useLoaderData, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { MdEdit, MdPrint } from "react-icons/md";
import { Card, FeeCalculator, FeesCard, HistoryCard, InspectionsCard, StatusBadge, WorkflowActions } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formatDate, formToObject, hasRole } from "../../utils/format";

export const loader = async ({ params }) => {
    const { data } = await customFetch.get(`/certificates/${params.id}`);
    return data;
};

export const action = async ({ request, params }) => {
    const { intent, ...data } = formToObject(await request.formData());
    const url = `/certificates/${params.id}`;
    try {
        switch (intent) {
            case "fees":
                await customFetch.put(`${url}/fees`, { fees: JSON.parse(data.fees) });
                toast.success("Assessment saved");
                break;
            case "workflow": {
                const { action, ...body } = data;
                await customFetch.post(`${url}/actions/${action}`, body);
                toast.success("Request updated");
                break;
            }
            case "delete":
                await customFetch.delete(url);
                toast.success("Request deleted");
                return redirect("/dashboard/certificates");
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

const EDITABLE = ["for_inspection", "for_correction"];
const SHOW_FEES = ["for_assessment", "for_payment", "for_approval", "issued", "released"];

const CertificateDetails = () => {
    const { certificate: c } = useLoaderData();
    const { user, options } = useOutletContext();
    const cert = options.certificate;
    const type = cert.types[c.type];
    const { owner, location, building, electrical = {} } = c;

    const canEdit = EDITABLE.includes(c.status) && hasRole(user, "receiving");
    const canAssess = c.status === "for_assessment" && hasRole(user, "assessor");
    // Lines from the calculator; `applied` re-mounts the fees form with them.
    const [calculated, setCalculated] = useState(null);
    const [applied, setApplied] = useState(0);
    const isIssued = ["issued", "released"].includes(c.status);
    const printLink = "inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50";

    return (
        <div className="space-y-6">
            <Card>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{type.label}</div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-xl font-semibold text-slate-800">{c.requestNo}</h1>
                            <StatusBadge status={c.status} label={cert.statusLabels[c.status]} />
                        </div>
                        <p className="text-sm text-slate-600">{building.name}</p>
                        {c.certificateNo && (
                            <p className="mt-1 text-sm font-medium text-green-700">
                                Certificate No. {c.certificateNo} · issued {formatDate(c.dateIssued)}
                                {c.validUntil && ` · valid until ${formatDate(c.validUntil)}`}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                        {canEdit && (
                            <Link to="edit" className={printLink}>
                                <MdEdit /> Edit
                            </Link>
                        )}
                        {c.fees.length > 0 && (
                            <a href={`/print-certificate/payment/${c._id}`} target="_blank" rel="noreferrer" className={printLink}>
                                <MdPrint /> Order of Payment
                            </a>
                        )}
                        {isIssued && (
                            <a href={`/print-certificate/certificate/${c._id}`} target="_blank" rel="noreferrer" className={printLink}>
                                <MdPrint /> {type.short === "CFEI" ? "CFEI" : "Certificate"}
                            </a>
                        )}
                        {hasRole(user) && !isIssued && (
                            <Form
                                method="post"
                                onSubmit={(e) => {
                                    if (!confirm(`Delete ${c.requestNo}? This cannot be undone.`)) e.preventDefault();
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
                    <WorkflowActions workflow={cert.workflow} permit={c} user={user} isCertificate />
                </div>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
                <div className="min-w-0 space-y-6">
                    <Card title="Request Details">
                        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <Field label="Owner">{c.ownerName}</Field>
                            <Field label="Contact">{[owner.contactNo, owner.email].filter(Boolean).join(" · ")}</Field>
                            <Field label="Owner address">{owner.address}</Field>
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
                            <Field label="Building permit">
                                {c.buildingPermit ? (
                                    <Link to={`/dashboard/permits/${c.buildingPermit}`} className="text-blue-700 hover:underline">
                                        {c.buildingPermitNo}
                                    </Link>
                                ) : (
                                    c.buildingPermitNo
                                )}
                            </Field>
                            <Field label="Occupancy">
                                {building.occupancyGroup && options.occupancyGroups[building.occupancyGroup]}
                                {building.use && ` — ${building.use}`}
                            </Field>
                            <Field label="Storeys / Floor area">
                                {building.numberOfStoreys ?? "—"} / {building.totalFloorArea ?? "—"} sq.m
                            </Field>
                            {c.type === "cfei" && (
                                <>
                                    <Field label="Electrical permit no.">{electrical.electricalPermitNo}</Field>
                                    <Field label="Connected load">
                                        {electrical.connectedLoad != null && `${electrical.connectedLoad} kVA`}
                                    </Field>
                                    <Field label="Electrical engineer">
                                        {[electrical.engineerName, electrical.engineerPrcNo && `PRC ${electrical.engineerPrcNo}`]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </Field>
                                </>
                            )}
                            {c.type === "annual" && <Field label="Inspection for year">{c.inspectionYear}</Field>}
                        </dl>
                    </Card>

                    <InspectionsCard certificate={c} />
                    {canAssess && (
                        <FeeCalculator
                            certificate={c}
                            options={options}
                            onApply={(lines) => {
                                setCalculated(lines);
                                setApplied((n) => n + 1);
                            }}
                        />
                    )}
                    {SHOW_FEES.includes(c.status) && (
                        <FeesCard
                            key={`${c.updatedAt}-${applied}`}
                            permit={c}
                            presets={cert.feePresets}
                            editable={canAssess}
                            initialFees={applied ? calculated : undefined}
                            defaultDescription={cert.feePresets[c.type === "cfei" ? 0 : 1]}
                        />
                    )}
                </div>
                <div>
                    <HistoryCard permit={c} statusLabels={cert.statusLabels} />
                </div>
            </div>
        </div>
    );
};

export default CertificateDetails;
