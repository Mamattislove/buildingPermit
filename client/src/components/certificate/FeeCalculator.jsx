// Computes CFEI / annual inspection fees from the New Schedule of Fees
// (NBCDO MC No. 03, s. 2016). The server does the math; "Use these fees"
// copies the lines into the assessment form below, where they can be edited.
import { useState } from "react";
import { toast } from "react-toastify";
import { MdDelete } from "react-icons/md";
import Button from "../common/Button";
import Card from "../wrappers/Card";
import customFetch from "../../../utils/customFetch";
import { errorMessage, formatPeso } from "../../../utils/format";

const inputClass = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none";

const Num = ({ label, value, onChange, step = "1", hint }) => (
    <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
        <input type="number" min="0" step={step} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
        {hint && <span className="mt-0.5 block text-xs text-slate-400">{hint}</span>}
    </label>
);

const Select = ({ label, value, onChange, options, placeholder }) => (
    <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${inputClass} bg-white`}>
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map(([v, text]) => (
                <option key={v} value={v}>
                    {text}
                </option>
            ))}
        </select>
    </label>
);

// Rows of "item + quantity" for mechanical and electronics.
const ItemRows = ({ title, catalogue, rows, setRows }) => (
    <div className="space-y-2">
        <div className="text-sm font-medium text-slate-700">{title}</div>
        {rows.map((row, i) => {
            const item = catalogue.find((c) => c.code === row.code);
            return (
                <div key={i} className="grid grid-cols-[1fr_7rem_auto] items-center gap-2">
                    <select
                        value={row.code}
                        onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, code: e.target.value } : r)))}
                        className={`${inputClass} bg-white`}
                    >
                        {catalogue.map((c) => (
                            <option key={c.code} value={c.code}>
                                {c.label} — P{c.rate}/{c.unit}
                            </option>
                        ))}
                    </select>
                    <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder={item ? `no. of ${item.unit}` : "qty"}
                        value={row.quantity}
                        onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, quantity: e.target.value } : r)))}
                        className={inputClass}
                    />
                    <button
                        type="button"
                        onClick={() => setRows(rows.filter((_, j) => j !== i))}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Remove item"
                    >
                        <MdDelete className="size-5" />
                    </button>
                </div>
            );
        })}
        <Button variant="secondary" className="py-1" onClick={() => setRows([...rows, { code: catalogue[0].code, quantity: "" }])}>
            Add item
        </Button>
    </div>
);

const ElectricalInputs = ({ v, set, schedule }) => (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Num label="Total connected load (kVA)" step="any" value={v.connectedLoad} onChange={set("connectedLoad")} hint="Sec. 4.a" />
        <Num label="Transformer / UPS / generator (kVA)" step="any" value={v.transformerCapacity} onChange={set("transformerCapacity")} hint="Sec. 4.b" />
        <Num label="Power supply poles" value={v.poles} onChange={set("poles")} hint="Sec. 4.c.i" />
        <Num label="Guying attachments" value={v.guyingAttachments} onChange={set("guyingAttachments")} hint="Sec. 4.c.ii" />
        <Select
            label="Use (for meters / wiring)"
            value={v.electricalUse}
            onChange={set("electricalUse")}
            options={Object.entries(schedule.electricalUses).map(([k, u]) => [k, u.label])}
        />
        <Num label="Electric meters" value={v.electricMeters} onChange={set("electricMeters")} hint="Sec. 4.d" />
        <Num label="Wiring permits issued" value={v.wiringPermits} onChange={set("wiringPermits")} hint="Sec. 4.d" />
    </div>
);

const FeeCalculator = ({ certificate, options, onApply }) => {
    const schedule = options.certificate.feeSchedule;
    const isCfei = certificate.type === "cfei";

    const [v, setV] = useState({
        connectedLoad: certificate.electrical?.connectedLoad ?? "",
        electricalUse: certificate.building?.occupancyGroup === "A" ? "residential" : "commercial",
        occupancyGroup: certificate.building?.occupancyGroup || "",
        floorArea: certificate.building?.totalFloorArea ?? "",
        services: [],
        appendages: [],
    });
    const [mechanical, setMechanical] = useState([]);
    const [electronics, setElectronics] = useState([]);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);

    const set = (key) => (value) => setV((old) => ({ ...old, [key]: value }));

    const compute = async () => {
        setBusy(true);
        try {
            const { data } = await customFetch.post(`/certificates/${certificate._id}/fees/calculate`, {
                ...v,
                mechanical,
                electronics,
            });
            setResult(data);
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setBusy(false);
        }
    };

    const toggleService = (s) =>
        set("services")(v.services.includes(s) ? v.services.filter((x) => x !== s) : [...v.services, s]);

    return (
        <Card title={isCfei ? "Compute CFEI Fee" : "Compute Annual Inspection Fees"}>
            <p className="mb-4 text-xs text-slate-500">Based on the {schedule.source}.</p>
            <div className="space-y-5">
                {isCfei ? (
                    <>
                        <p className="text-sm text-slate-600">
                            The inspection fee is 10% of the Total Electrical Fees (Sec. 11.e.i). Enter the electrical items:
                        </p>
                        <ElectricalInputs v={v} set={set} schedule={schedule} />
                    </>
                ) : (
                    <>
                        <section className="space-y-3">
                            <div className="text-sm font-semibold text-slate-700">Building (Sec. 11.a–c)</div>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="sm:col-span-2">
                                    <Select
                                        label="Occupancy group"
                                        value={v.occupancyGroup}
                                        onChange={set("occupancyGroup")}
                                        placeholder="Select..."
                                        options={Object.entries(options.occupancyGroups)}
                                    />
                                </div>
                                {!["A", "C"].includes(v.occupancyGroup) && (
                                    <Num label="Floor area (sq.m)" step="any" value={v.floorArea} onChange={set("floorArea")} hint="Sec. 11.b" />
                                )}
                                {v.occupancyGroup === "C" && (
                                    <div className="sm:col-span-2">
                                        <Select
                                            label="Class (Sec. 11.c)"
                                            value={v.assemblyClass}
                                            onChange={set("assemblyClass")}
                                            placeholder="Select..."
                                            options={Object.entries(schedule.assemblyClasses).map(([k, c]) => [k, `${c.label} — P${c.amount}`])}
                                        />
                                    </div>
                                )}
                            </div>
                            {v.occupancyGroup === "A" && (
                                <div className="rounded-md bg-slate-50 p-3 text-sm">
                                    <div className="mb-1 text-slate-600">
                                        Single detached dwellings and duplexes are not subject to annual inspection. If the owner
                                        requested it, tick the services (P120 each, Sec. 11.a.ii):
                                    </div>
                                    <div className="grid gap-1 sm:grid-cols-2">
                                        {schedule.residentialServices.map((s) => (
                                            <label key={s} className="flex items-center gap-2">
                                                <input type="checkbox" checked={v.services.includes(s)} onChange={() => toggleService(s)} />
                                                {s}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div className="space-y-2">
                                <div className="text-sm font-medium text-slate-700">Appendages (Sec. 11.b.i–ii)</div>
                                {v.appendages.map((a, i) => (
                                    <div key={i} className="grid grid-cols-[10rem_auto] items-center gap-2">
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            placeholder="area (sq.m)"
                                            value={a.area}
                                            onChange={(e) => set("appendages")(v.appendages.map((x, j) => (j === i ? { area: e.target.value } : x)))}
                                            className={inputClass}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => set("appendages")(v.appendages.filter((_, j) => j !== i))}
                                            className="justify-self-start text-slate-400 hover:text-red-600"
                                            aria-label="Remove appendage"
                                        >
                                            <MdDelete className="size-5" />
                                        </button>
                                    </div>
                                ))}
                                <Button variant="secondary" className="py-1" onClick={() => set("appendages")([...v.appendages, { area: "" }])}>
                                    Add appendage
                                </Button>
                            </div>
                        </section>

                        <section className="space-y-3">
                            <div className="text-sm font-semibold text-slate-700">Plumbing (Sec. 11.d)</div>
                            <div className="grid gap-3 sm:grid-cols-4">
                                <Num label="Plumbing units" value={v.plumbingUnits} onChange={set("plumbingUnits")} hint="P60 each" />
                            </div>
                        </section>

                        <section className="space-y-3">
                            <div className="text-sm font-semibold text-slate-700">Electrical (Sec. 11.e.ii — same as Sec. 4)</div>
                            <ElectricalInputs v={v} set={set} schedule={schedule} />
                        </section>

                        <ItemRows title="Mechanical (Sec. 11.f)" catalogue={schedule.mechanicalItems} rows={mechanical} setRows={setMechanical} />
                        <ItemRows title="Electronics (Sec. 7 / 11.g)" catalogue={schedule.electronicsItems} rows={electronics} setRows={setElectronics} />
                    </>
                )}

                <div>
                    <Button onClick={compute} disabled={busy}>
                        {busy ? "Computing..." : "Compute fees"}
                    </Button>
                </div>

                {result && (
                    <div className="space-y-3 rounded-md border border-slate-200 p-4">
                        {result.notes?.map((n) => (
                            <p key={n} className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">
                                {n}
                            </p>
                        ))}
                        {result.lines.length > 0 && (
                            <>
                                {isCfei && result.basis?.lines.length > 0 && (
                                    <div className="text-xs text-slate-500">
                                        <div className="font-medium">Total Electrical Fees (basis)</div>
                                        {result.basis.lines.map((l) => (
                                            <div key={l.description} className="flex justify-between gap-4">
                                                <span>{l.description}</span>
                                                <span>{formatPeso(l.amount)}</span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between gap-4 border-t border-slate-200 font-medium">
                                            <span>Total</span>
                                            <span>{formatPeso(result.basis.total)}</span>
                                        </div>
                                    </div>
                                )}
                                <table className="w-full text-sm">
                                    <tbody>
                                        {result.lines.map((l) => (
                                            <tr key={l.description} className="border-b border-slate-100">
                                                <td className="py-1.5 pr-4 text-slate-700">{l.description}</td>
                                                <td className="py-1.5 text-right">{formatPeso(l.amount)}</td>
                                            </tr>
                                        ))}
                                        <tr className="font-semibold">
                                            <td className="py-2">Total</td>
                                            <td className="py-2 text-right">{formatPeso(result.total)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                <Button
                                    variant="success"
                                    onClick={() => {
                                        onApply(result.lines);
                                        toast.info("Fees copied to the assessment below. Review, then Save assessment.");
                                    }}
                                >
                                    Use these fees
                                </Button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </Card>
    );
};

export default FeeCalculator;
