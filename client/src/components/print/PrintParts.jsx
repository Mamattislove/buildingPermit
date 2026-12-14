// Building blocks for the printable A4 forms (permits and certificates).
import { formatDate, formatPeso, locationText } from "../../../utils/format";

export const Line = ({ label, value, className = "" }) => (
    <div className={`flex items-end gap-2 ${className}`}>
        <span className="shrink-0 text-[11px] uppercase text-slate-600">{label}</span>
        <span className="min-h-5 flex-1 border-b border-slate-800 px-1 text-sm font-medium">{value}</span>
    </div>
);

export const Header = ({ office, title }) => (
    <div className="text-center">
        <div className="text-xs">Republic of the Philippines</div>
        <div className="text-sm font-semibold uppercase">{office.lgu}</div>
        <div className="text-xs">{office.province}</div>
        <div className="mt-1 text-base font-bold uppercase tracking-wide">{office.name}</div>
        <div className="mt-4 text-2xl font-bold uppercase tracking-[0.2em]">{title}</div>
    </div>
);

export const Signature = ({ name, position }) => (
    <div className="w-64 text-center">
        <div className="border-b border-slate-800 pb-0.5 text-sm font-bold uppercase">{name}</div>
        <div className="text-xs">{position}</div>
    </div>
);


// A4 sheet with a Print button (hidden when printing).
export const PrintPage = ({ children }) => (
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
            {children}
        </div>
    </div>
);

// Order of payment for any record with fees (permit or certificate).
export const OrderOfPayment = ({ office, referenceLabel, referenceNo, assessedAt, ownerName, subject, location, fees, totalFees, assessedBy, payment }) => (
    <>
        <Header office={office} title="Order of Payment" />
        <div className="mt-6 space-y-3">
            <div className="grid grid-cols-2 gap-4">
                <Line label={referenceLabel} value={referenceNo} />
                <Line label="Date" value={formatDate(assessedAt)} />
            </div>
            <Line label="Name of owner" value={ownerName} />
            <Line label="Particulars" value={subject} />
            <Line label="Location" value={locationText(location)} />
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
                {fees.map((f, i) => (
                    <tr key={i} className="border-b border-slate-300">
                        <td className="px-3 py-1.5">{f.description}</td>
                        <td className="px-3 py-1.5 text-right">{formatPeso(f.amount)}</td>
                    </tr>
                ))}
                <tr className="border-t border-slate-800 font-bold">
                    <td className="px-3 py-2">TOTAL AMOUNT DUE</td>
                    <td className="px-3 py-2 text-right">{formatPeso(totalFees)}</td>
                </tr>
            </tbody>
        </table>

        <div className="mt-16 flex justify-between">
            <Signature name={assessedBy} position="Assessed by" />
            <div className="w-64 space-y-3">
                <Line label="O.R. No." value={payment?.orNumber} />
                <Line label="Date paid" value={formatDate(payment?.datePaid)} />
            </div>
        </div>
    </>
);
