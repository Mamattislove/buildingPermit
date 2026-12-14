import { Form, useNavigation } from "react-router-dom";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import Card from "../wrappers/Card";

const STATUS_OPTIONS = [
    ["pending", "Pending"],
    ["submitted", "Submitted"],
    ["n/a", "N/A"],
];

const RequirementsCard = ({ permit, editable }) => {
    const navigation = useNavigation();
    const done = permit.requirements.filter((r) => r.status !== "pending").length;

    return (
        <Card title={`Documentary Requirements (${done}/${permit.requirements.length})`}>
            <Form method="post">
                <input type="hidden" name="intent" value="requirements" />
                <ul className="divide-y divide-slate-100 text-sm">
                    {permit.requirements.map((r, i) => (
                        <li key={r.code} className="grid gap-2 py-2 sm:grid-cols-[1fr_8rem_12rem] sm:items-center">
                            <span className="text-slate-700">{r.label}</span>
                            <input type="hidden" name={`requirements.${i}.code`} value={r.code} />
                            {editable ? (
                                <>
                                    <select
                                        name={`requirements.${i}.status`}
                                        defaultValue={r.status}
                                        className="rounded-md border border-slate-300 bg-white px-2 py-1"
                                    >
                                        {STATUS_OPTIONS.map(([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        name={`requirements.${i}.remarks`}
                                        defaultValue={r.remarks}
                                        placeholder="Remarks"
                                        className="rounded-md border border-slate-300 px-2 py-1"
                                    />
                                </>
                            ) : (
                                <>
                                    <span>
                                        <StatusBadge status={r.status} />
                                    </span>
                                    <span className="text-slate-500">{r.remarks}</span>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
                {editable && (
                    <div className="mt-4 flex justify-end">
                        <Button type="submit" disabled={navigation.state === "submitting"}>
                            Save checklist
                        </Button>
                    </div>
                )}
            </Form>
        </Card>
    );
};

export default RequirementsCard;
