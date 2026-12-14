// Buttons that move the application to its next stage. Actions that need
// extra input (remarks, O.R. no., receiver) open a small form first.
import { useState } from "react";
import { Form, useNavigation } from "react-router-dom";
import Button from "../common/Button";
import InputField from "../common/InputField";
import { allowedActions, formatPeso, toDateInput } from "../../../utils/format";

const BUTTON_TEXT = {
    startEvaluation: "Forward for Evaluation",
    returnForCompliance: "Return for Compliance",
    resubmit: "Compliance Resubmitted",
    endorseForAssessment: "Endorse for Assessment",
    issueOrderOfPayment: "Issue Order of Payment",
    recordPayment: "Record Payment",
    approve: "Approve & Issue Permit",
    release: "Release Permit",
    disapprove: "Disapprove",
    cancel: "Cancel Application",
    // certificates
    passInspection: "Inspection Passed",
    failInspection: "Inspection Failed",
    requestReinspection: "Request Re-inspection",
};

// Certificates say "Request" instead of "Application".
const CERT_BUTTON_TEXT = {
    ...BUTTON_TEXT,
    cancel: "Cancel Request",
    approve: "Approve & Issue Certificate",
    release: "Release Certificate",
};

const VARIANT = {
    returnForCompliance: "secondary",
    disapprove: "danger",
    cancel: "secondary",
    approve: "success",
    passInspection: "success",
    failInspection: "danger",
};

const NEEDS_FORM = ["recordPayment", "release", "passInspection", "failInspection"];
const INSPECTION = ["passInspection", "failInspection"];

// `permit` is the record (a building permit or a certificate).
const WorkflowActions = ({ workflow, permit, user, isCertificate = false }) => {
    const text = isCertificate ? CERT_BUTTON_TEXT : BUTTON_TEXT;
    const [open, setOpen] = useState(null);
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";
    const actions = allowedActions(workflow, permit, user);

    if (!actions.length) return null;
    const current = actions.find((a) => a.key === open);

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
                {actions.map((action) =>
                    action.remarksRequired || NEEDS_FORM.includes(action.key) ? (
                        <Button
                            key={action.key}
                            variant={VARIANT[action.key]}
                            onClick={() => setOpen(open === action.key ? null : action.key)}
                        >
                            {text[action.key] || action.label}
                        </Button>
                    ) : (
                        <Form method="post" key={action.key} onSubmit={() => setOpen(null)}>
                            <input type="hidden" name="intent" value="workflow" />
                            <Button
                                type="submit"
                                name="action"
                                value={action.key}
                                variant={VARIANT[action.key]}
                                disabled={isSubmitting}
                            >
                                {text[action.key] || action.label}
                            </Button>
                        </Form>
                    ),
                )}
            </div>

            {current && (
                <Form
                    method="post"
                    onSubmit={() => setOpen(null)}
                    className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                >
                    <input type="hidden" name="intent" value="workflow" />
                    <input type="hidden" name="action" value={current.key} />
                    {current.key === "recordPayment" && (
                        <>
                            <InputField label="O.R. number" name="orNumber" required />
                            <InputField
                                label={`Amount (due ${formatPeso(permit.totalFees)})`}
                                name="amount"
                                type="number"
                                step="0.01"
                                defaultValue={permit.totalFees}
                                required
                            />
                            <InputField label="Date paid" name="datePaid" type="date" defaultValue={toDateInput(new Date())} />
                        </>
                    )}
                    {INSPECTION.includes(current.key) && (
                        <InputField label="Date inspected" name="dateInspected" type="date" defaultValue={toDateInput(new Date())} required />
                    )}
                    {current.key === "passInspection" && (
                        <label className="block sm:col-span-2">
                            <span className="mb-1 block text-sm font-medium text-slate-700">Findings / notes (optional)</span>
                            <textarea
                                name="remarks"
                                rows={2}
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                            />
                        </label>
                    )}
                    {current.key === "release" && (
                        <InputField label="Received by" name="releasedTo" required />
                    )}
                    {current.remarksRequired && (
                        <label className="block sm:col-span-2">
                            <span className="mb-1 block text-sm font-medium text-slate-700">
                                {current.key === "failInspection" ? "Findings to correct" : "Remarks / reason"}
                            </span>
                            <textarea
                                name="remarks"
                                rows={2}
                                required
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                            />
                        </label>
                    )}
                    <Button type="submit" variant={VARIANT[current.key]} disabled={isSubmitting}>
                        Confirm
                    </Button>
                </Form>
            )}
        </div>
    );
};

export default WorkflowActions;
