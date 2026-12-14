const COLORS = {
    filed: "bg-slate-100 text-slate-700",
    under_evaluation: "bg-blue-100 text-blue-700",
    for_compliance: "bg-amber-100 text-amber-800",
    for_assessment: "bg-violet-100 text-violet-700",
    for_payment: "bg-orange-100 text-orange-700",
    for_approval: "bg-cyan-100 text-cyan-800",
    issued: "bg-green-100 text-green-700",
    released: "bg-emerald-600 text-white",
    disapproved: "bg-red-100 text-red-700",
    cancelled: "bg-zinc-200 text-zinc-600",
    // certificate statuses
    for_inspection: "bg-blue-100 text-blue-700",
    for_correction: "bg-amber-100 text-amber-800",
    // inspection results
    passed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    // evaluation / requirement statuses
    pending: "bg-slate-100 text-slate-600",
    submitted: "bg-green-100 text-green-700",
    compliant: "bg-green-100 text-green-700",
    non_compliant: "bg-red-100 text-red-700",
    "n/a": "bg-zinc-100 text-zinc-500",
};

const StatusBadge = ({ status, label }) => (
    <span
        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
            COLORS[status] || COLORS.pending
        }`}
    >
        {label || status.replace(/_/g, " ")}
    </span>
);

export default StatusBadge;
