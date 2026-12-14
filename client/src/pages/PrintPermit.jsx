// Printable Building Permit and Order of Payment (A4). Opened in a new tab
// from the permit page: /print/permit/:id and /print/payment/:id
import { redirect, useLoaderData, useParams } from "react-router-dom";
import customFetch from "../../utils/customFetch";
import { formatDate, formatPeso } from "../../utils/format";

export const loader = async ({ params }) => {
    try {
        const [{ data }, { data: options }] = await Promise.all([
            customFetch.get(`/permits/${params.id}`),
            customFetch.get("/permits/options"),
        ]);
        return { permit: data.permit, options };
    } catch {
        return redirect("/login");
    }
};

const Line = ({ label, value, className = "" }) => (
    <div className={`flex items-end gap-2 ${className}`}>
        <span className="shrink-0 text-[11px] uppercase text-slate-600">{label}</span>
        <span className="min-h-5 flex-1 border-b border-slate-800 px-1 text-sm font-medium">{value}</span>
    </div>
);

const Header = ({ office, title }) => (
    <div className="text-center">
        <div className="text-xs">Republic of the Philippines</div>
        <div className="text-sm font-semibold uppercase">{office.lgu}</div>
        <div className="text-xs">{office.province}</div>
        <div className="mt-1 text-base font-bold uppercase tracking-wide">{office.name}</div>
        <div className="mt-4 text-2xl font-bold uppercase tracking-[0.2em]">{title}</div>
    </div>
);

const Signature = ({ name, position }) => (
    <div className="w-64 text-center">
        <div className="border-b border-slate-800 pb-0.5 text-sm font-bold uppercase">{name}</div>
        <div className="text-xs">{position}</div>
    </div>
);

const locationText = ({ lotNo, blkNo, street, barangay, city, province }) =>
    [lotNo && `Lot ${lotNo}`, blkNo && `Blk ${blkNo}`, street, barangay && `Brgy. ${barangay}`, city, province]
        .filter(Boolean)
        .join(", ");

const BuildingPermitSheet = ({ permit, options }) => {
    const { project } = permit;
    return (
        <>
            <Header office={options.office} title="Building Permit" />
            <div className="mt-6 flex justify-between text-sm">
                <div>
                    Permit No.: <span className="font-bold">{permit.permitNo}</span>
                </div>
                <div>
                    Date Issued: <span className="font-bold">{formatDate(permit.dateIssued)}</span>
                </div>
            </div>
            <div className="text-sm">Application No.: {permit.applicationNo}</div>

            <p className="mt-6 text-sm leading-relaxed">
                This <b>PERMIT</b> is issued pursuant to Sections 207, 301, 302, 303 and 304 of the National
                Building Code of the Philippines (P.D. 1096), its Revised IRR, and other referral codes, to:
            </p>

            <div className="mt-4 space-y-3">
                <Line label="Owner / Permittee" value={permit.ownerName} />
                <Line label="Project title" value={project.title} />
                <div className="grid grid-cols-2 gap-4">
                    <Line label="Scope of work" value={permit.scopeOthers || permit.scopeOfWork} />
                    <Line label="Type" value={permit.applicationType} />
                </div>
                <Line label="Location" value={locationText(permit.location)} />
                <div className="grid grid-cols-2 gap-4">
                    <Line label="TCT No." value={permit.location.tctNo} />
                    <Line label="Tax Dec. No." value={permit.location.taxDecNo} />
                </div>
                <Line label="Use / character of occupancy" value={options.occupancyGroups[project.occupancyGroup]} />
                <div className="grid grid-cols-3 gap-4">
                    <Line label="Storeys" value={project.numberOfStoreys} />
                    <Line label="Units" value={project.numberOfUnits} />
                    <Line label="Floor area (sq.m)" value={project.totalFloorArea} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Line label="Estimated cost" value={project.estimatedCost != null && formatPeso(project.estimatedCost)} />
                    <Line label="Proposed start" value={formatDate(project.proposedStart)} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                    <Line label="O.R. No." value={permit.payment?.orNumber} />
                    <Line label="Amount paid" value={permit.payment?.amount != null && formatPeso(permit.payment.amount)} />
                    <Line label="Date paid" value={formatDate(permit.payment?.datePaid)} />
                </div>
            </div>

            <div className="mt-6 text-[11px] leading-snug text-slate-700">
                <div className="font-semibold">CONDITIONS:</div>
                <ol className="list-decimal pl-5">
                    <li>All works shall conform to the approved plans and specifications and to the provisions of P.D. 1096 and its referral codes.</li>
                    <li>This permit shall be null and void if the work is not commenced within one (1) year from the date of issuance, or is suspended or abandoned for a period of 120 days (Sec. 305, P.D. 1096).</li>
                    <li>A duly licensed architect / civil engineer shall be in charge of the construction, and the construction logbook shall be kept at the site.</li>
                    <li>A Certificate of Occupancy shall be secured prior to actual use or occupancy of the building.</li>
                    <li>This permit shall be posted at a conspicuous place at the site during construction.</li>
                </ol>
            </div>

            <div className="mt-14 flex justify-end">
                <Signature name={permit.approvedBy} position="Building Official" />
            </div>
            <div className="mt-10 text-[10px] text-slate-500">Not valid without the official seal.</div>
        </>
    );
};

const OrderOfPaymentSheet = ({ permit, options }) => (
    <>
        <Header office={options.office} title="Order of Payment" />
        <div className="mt-6 space-y-3">
            <div className="grid grid-cols-2 gap-4">
                <Line label="Application No." value={permit.applicationNo} />
                <Line label="Date" value={formatDate(permit.assessedAt)} />
            </div>
            <Line label="Name of owner" value={permit.ownerName} />
            <Line label="Project" value={permit.project.title} />
            <Line label="Location" value={locationText(permit.location)} />
        </div>

        <p className="mt-6 text-sm">
            <b>To the Municipal / City Treasurer:</b> Please collect the following fees:
        </p>
        <table className="mt-2 w-full border border-slate-800 text-sm">
            <thead>
                <tr className="border-b border-slate-800 bg-slate-100">
                    <th className="px-3 py-1.5 text-left">Particulars</th>
                    <th className="w-40 px-3 py-1.5 text-right">Amount</th>
                </tr>
            </thead>
            <tbody>
                {permit.fees.map((f, i) => (
                    <tr key={i} className="border-b border-slate-300">
                        <td className="px-3 py-1.5">{f.description}</td>
                        <td className="px-3 py-1.5 text-right">{formatPeso(f.amount)}</td>
                    </tr>
                ))}
                <tr className="border-t border-slate-800 font-bold">
                    <td className="px-3 py-2">TOTAL AMOUNT DUE</td>
                    <td className="px-3 py-2 text-right">{formatPeso(permit.totalFees)}</td>
                </tr>
            </tbody>
        </table>

        <div className="mt-16 flex justify-between">
            <Signature name={permit.assessedBy} position="Assessed by" />
            <div className="w-64 space-y-3">
                <Line label="O.R. No." value={permit.payment?.orNumber} />
                <Line label="Date paid" value={formatDate(permit.payment?.datePaid)} />
            </div>
        </div>
    </>
);

const PrintPermit = () => {
    const { permit, options } = useLoaderData();
    const { kind } = useParams();

    return (
        <div className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
            <style>{"@page { size: A4; margin: 15mm; }"}</style>
            <div className="mx-auto mb-4 flex w-[210mm] max-w-full justify-end gap-2 print:hidden">
                <button
                    onClick={() => window.print()}
                    className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                    Print
                </button>
            </div>
            <div className="mx-auto w-[210mm] max-w-full bg-white p-[15mm] text-slate-900 shadow print:w-auto print:p-0 print:shadow-none">
                {kind === "permit" ? (
                    <BuildingPermitSheet permit={permit} options={options} />
                ) : (
                    <OrderOfPaymentSheet permit={permit} options={options} />
                )}
            </div>
        </div>
    );
};

export default PrintPermit;
