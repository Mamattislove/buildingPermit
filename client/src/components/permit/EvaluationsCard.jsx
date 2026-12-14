import { Form, useNavigation } from "react-router-dom";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import Card from "../wrappers/Card";
import { formatDateTime } from "../../../utils/format";

const STATUS_OPTIONS = [
    ["pending", "Pending"],
    ["compliant", "Compliant"],
    ["non_compliant", "Non-compliant"],
    ["n/a", "N/A"],
];

const EvaluationsCard = ({ permit, editable }) => {
    const navigation = useNavigation();

    return (
        <Card title="Technical Evaluation">
            <ul className="divide-y divide-slate-100 text-sm">
                {permit.evaluations.map((e) => (
                    <li key={e.discipline} className="py-3">
                        {editable ? (
                            <Form method="post" className="grid gap-2 sm:grid-cols-[10rem_9rem_1fr_auto] sm:items-center">
                                <input type="hidden" name="intent" value="evaluation" />
                                <input type="hidden" name="discipline" value={e.discipline} />
                                <span className="font-medium text-slate-700">{e.label}</span>
                                <select
                                    name="status"
                                    defaultValue={e.status}
                                    className="rounded-md border border-slate-300 bg-white px-2 py-1"
                                >
                                    {STATUS_OPTIONS.map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    name="remarks"
                                    defaultValue={e.remarks}
                                    placeholder="Findings / remarks (required if non-compliant)"
                                    className="rounded-md border border-slate-300 px-2 py-1"
                                />
                                <Button type="submit" variant="secondary" className="py-1" disabled={navigation.state === "submitting"}>
                                    Save
                                </Button>
                            </Form>
                        ) : (
                            <div className="grid gap-2 sm:grid-cols-[10rem_9rem_1fr] sm:items-center">
                                <span className="font-medium text-slate-700">{e.label}</span>
                                <span>
                                    <StatusBadge status={e.status} />
                                </span>
                                <span className="text-slate-600">{e.remarks}</span>
                            </div>
                        )}
                        {e.evaluatedBy && (
                            <div className="mt-1 text-xs text-slate-400 sm:pl-[10.5rem]">
                                {e.evaluatedBy} · {formatDateTime(e.evaluatedAt)}
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </Card>
    );
};

export default EvaluationsCard;
