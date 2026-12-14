import StatusBadge from "../common/StatusBadge";
import Card from "../wrappers/Card";
import { formatDateTime } from "../../../utils/format";

const HistoryCard = ({ permit, statusLabels }) => (
    <Card title="Routing History">
        <ol className="relative space-y-4 border-l border-slate-200 pl-5 text-sm">
            {[...permit.history].reverse().map((h, i) => (
                <li key={i}>
                    <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-white bg-slate-400" />
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-800">{h.action}</span>
                        <StatusBadge status={h.status} label={statusLabels[h.status]} />
                    </div>
                    {h.remarks && <div className="text-slate-600">{h.remarks}</div>}
                    <div className="text-xs text-slate-400">
                        {h.byName} · {formatDateTime(h.at)}
                    </div>
                </li>
            ))}
        </ol>
    </Card>
);

export default HistoryCard;
