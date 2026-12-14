import { useState } from "react";
import { Form, useNavigation } from "react-router-dom";
import { MdDelete } from "react-icons/md";
import Button from "../common/Button";
import Card from "../wrappers/Card";
import { formatDate, formatPeso } from "../../../utils/format";

// `initialFees` (optional) pre-fills the form, e.g. from the fee calculator.
const FeesCard = ({ permit, presets, editable, initialFees, defaultDescription = "Filing Fee" }) => {
    const navigation = useNavigation();
    const [fees, setFees] = useState(
        initialFees || (permit.fees.length ? permit.fees : [{ description: defaultDescription, amount: "" }]),
    );
    const total = fees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

    const update = (i, field, value) =>
        setFees(fees.map((f, j) => (j === i ? { ...f, [field]: value } : f)));

    if (!editable && !permit.fees.length) return null;

    return (
        <Card title="Assessment of Fees">
            {editable ? (
                <Form method="post" className="space-y-3">
                    <input type="hidden" name="intent" value="fees" />
                    <input type="hidden" name="fees" value={JSON.stringify(fees)} />
                    <datalist id="fee-presets">
                        {presets.map((p) => (
                            <option key={p} value={p} />
                        ))}
                    </datalist>
                    {fees.map((fee, i) => (
                        <div key={i} className="grid grid-cols-[1fr_9rem_auto] gap-2">
                            <input
                                list="fee-presets"
                                value={fee.description}
                                onChange={(e) => update(i, "description", e.target.value)}
                                placeholder="Description"
                                required
                                className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                            />
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={fee.amount}
                                onChange={(e) => update(i, "amount", e.target.value)}
                                placeholder="0.00"
                                required
                                className="rounded-md border border-slate-300 px-2 py-1 text-right text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setFees(fees.filter((_, j) => j !== i))}
                                className="text-slate-400 hover:text-red-600"
                                aria-label="Remove fee"
                            >
                                <MdDelete className="size-5" />
                            </button>
                        </div>
                    ))}
                    <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                        <Button
                            variant="secondary"
                            onClick={() => setFees([...fees, { description: "", amount: "" }])}
                        >
                            Add line
                        </Button>
                        <div className="flex items-center gap-4">
                            <span className="text-sm font-semibold">Total: {formatPeso(total)}</span>
                            <Button type="submit" disabled={navigation.state === "submitting"}>
                                Save assessment
                            </Button>
                        </div>
                    </div>
                    <p className="text-xs text-slate-500">
                        Amounts follow your LGU fee schedule (NBC IRR / local revenue code).
                    </p>
                </Form>
            ) : (
                <table className="w-full text-sm">
                    <tbody>
                        {permit.fees.map((f, i) => (
                            <tr key={i} className="border-b border-slate-100">
                                <td className="py-1.5 text-slate-700">{f.description}</td>
                                <td className="py-1.5 text-right">{formatPeso(f.amount)}</td>
                            </tr>
                        ))}
                        <tr className="font-semibold">
                            <td className="py-2">Total</td>
                            <td className="py-2 text-right">{formatPeso(permit.totalFees)}</td>
                        </tr>
                    </tbody>
                </table>
            )}
            {permit.payment?.orNumber && (
                <div className="mt-3 rounded-md bg-green-50 p-3 text-sm text-green-800">
                    Paid {formatPeso(permit.payment.amount)} · O.R. No. {permit.payment.orNumber} ·{" "}
                    {formatDate(permit.payment.datePaid)} · received by {permit.payment.receivedBy}
                </div>
            )}
        </Card>
    );
};

export default FeesCard;
