// Site inspection results, newest first. The Inspector records them with the
// Pass / Fail buttons in the workflow actions.
import StatusBadge from "../common/StatusBadge";
import Card from "../wrappers/Card";
import { formatDate } from "../../../utils/format";

const InspectionsCard = ({ certificate }) => {
    const { inspections } = certificate;

    return (
        <Card title="Site Inspection">
            {inspections.length === 0 ? (
                <p className="text-sm text-slate-500">
                    {certificate.status === "for_inspection"
                        ? "Waiting for the inspector to visit the site."
                        : "No inspection recorded."}
                </p>
            ) : (
                <ol className="space-y-3 text-sm">
                    {[...inspections].reverse().map((ins, i) => (
                        <li key={i} className="rounded-md border border-slate-200 p-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={ins.result} label={ins.result === "passed" ? "Passed" : "Failed"} />
                                <span className="text-slate-700">
                                    {formatDate(ins.dateInspected)} · {ins.inspectedBy}
                                </span>
                                {i === 0 && inspections.length > 1 && (
                                    <span className="text-xs text-slate-400">latest of {inspections.length}</span>
                                )}
                            </div>
                            {ins.findings && <p className="mt-1 whitespace-pre-line text-slate-600">{ins.findings}</p>}
                        </li>
                    ))}
                </ol>
            )}
        </Card>
    );
};

export default InspectionsCard;
