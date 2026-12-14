// Printable CFEI / Certificate of Annual Inspection and their Order of
// Payment (A4): /print-certificate/certificate/:id and /print-certificate/payment/:id
import { redirect, useLoaderData, useParams } from "react-router-dom";
import customFetch from "../../utils/customFetch";
import { formatDate, formatPeso, locationText } from "../../utils/format";
import { Header, Line, OrderOfPayment, PrintPage, Signature } from "../components/print/PrintParts";

export const loader = async ({ params }) => {
    try {
        const [{ data }, { data: options }] = await Promise.all([
            customFetch.get(`/certificates/${params.id}`),
            customFetch.get("/permits/options"),
        ]);
        return { certificate: data.certificate, options };
    } catch {
        return redirect("/login");
    }
};

const CFEI_TEXT =
    "This is to certify that the electrical installation in the building described below has been inspected " +
    "and found to conform with the approved plans, the Philippine Electrical Code, and the National Building " +
    "Code of the Philippines (P.D. 1096) and its Revised IRR. The installation may be energized.";

const ANNUAL_TEXT =
    "This is to certify that the building described below has undergone the annual inspection required under " +
    "Section 216 of the National Building Code of the Philippines (P.D. 1096) and its Revised IRR, and was found " +
    "to be in compliance with its provisions as of the date of inspection.";

const CertificateSheet = ({ certificate: c, options }) => {
    const type = options.certificate.types[c.type];
    const passed = [...c.inspections].reverse().find((i) => i.result === "passed");
    const { building } = c;

    return (
        <>
            <Header office={options.office} title={type.label} />
            <div className="mt-6 flex justify-between text-sm">
                <div>
                    Certificate No.: <span className="font-bold">{c.certificateNo}</span>
                </div>
                <div>
                    Date Issued: <span className="font-bold">{formatDate(c.dateIssued)}</span>
                </div>
            </div>
            <div className="text-sm">Request No.: {c.requestNo}</div>

            <p className="mt-6 text-sm leading-relaxed">{c.type === "cfei" ? CFEI_TEXT : ANNUAL_TEXT}</p>

            <div className="mt-4 space-y-3">
                <Line label="Owner" value={c.ownerName} />
                <Line label="Building / project" value={building.name} />
                <Line label="Location" value={locationText(c.location)} />
                <div className="grid grid-cols-2 gap-4">
                    <Line label="Building permit no." value={c.buildingPermitNo} />
                    <Line label="Use / occupancy" value={building.use || options.occupancyGroups[building.occupancyGroup]} />
                </div>
                {c.type === "cfei" ? (
                    <div className="grid grid-cols-2 gap-4">
                        <Line label="Electrical permit no." value={c.electrical?.electricalPermitNo} />
                        <Line label="Connected load (kVA)" value={c.electrical?.connectedLoad} />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4">
                        <Line label="For the year" value={c.inspectionYear} />
                        <Line label="Valid until" value={formatDate(c.validUntil)} />
                    </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                    <Line label="Date inspected" value={formatDate(passed?.dateInspected)} />
                    <Line label="Inspected by" value={passed?.inspectedBy} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                    <Line label="O.R. No." value={c.payment?.orNumber} />
                    <Line label="Amount paid" value={c.payment?.amount != null && formatPeso(c.payment.amount)} />
                    <Line label="Date paid" value={formatDate(c.payment?.datePaid)} />
                </div>
            </div>

            <div className="mt-16 flex justify-end">
                <Signature name={c.approvedBy} position="Building Official" />
            </div>
            <div className="mt-10 text-[10px] text-slate-500">Not valid without the official seal.</div>
        </>
    );
};

const PrintCertificate = () => {
    const { certificate: c, options } = useLoaderData();
    const { kind } = useParams();
    const type = options.certificate.types[c.type];

    return (
        <PrintPage>
            {kind === "certificate" ? (
                <CertificateSheet certificate={c} options={options} />
            ) : (
                <OrderOfPayment
                    office={options.office}
                    referenceLabel="Request No."
                    referenceNo={c.requestNo}
                    assessedAt={c.assessedAt}
                    ownerName={c.ownerName}
                    subject={`${type.label} — ${c.building.name}`}
                    location={c.location}
                    fees={c.fees}
                    totalFees={c.totalFees}
                    assessedBy={c.assessedBy}
                    payment={c.payment}
                />
            )}
        </PrintPage>
    );
};

export default PrintCertificate;
