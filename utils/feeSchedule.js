// Fee schedule for CFEI and annual inspection, from the New Schedule of Fees
// and Other Charges of the Revised IRR of PD 1096 (NBCDO Memorandum Circular
// No. 03, Series of 2016, Annex "A"). Section numbers below refer to it.
//
// The calculators return suggested fee lines; the Assessor reviews them and
// can still edit any line before saving the assessment.

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
};
const count = (v) => Math.floor(num(v));
const peso = (n) =>
    `P${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ---- Section 4: Electrical fees ----------------------------------------------

// [upper kVA, base fee, rate per kVA above the previous bracket's limit]
const CONNECTED_LOAD = [
    [5, 200, 0],
    [50, 200, 20],
    [300, 1100, 10],
    [1500, 3600, 5],
    [6000, 9600, 2.5],
    [Infinity, 20850, 1.25],
];
const TRANSFORMER_CAPACITY = [
    [5, 40, 0],
    [50, 40, 4],
    [300, 220, 2],
    [1500, 720, 1],
    [6000, 1920, 0.5],
    [Infinity, 4170, 0.25],
];

// Base fee of the bracket + rate x kVA above the lower limit (Sec. 4.a / 4.b).
const kvaFee = (kva, table) => {
    let lower = 0;
    for (const [upper, base, rate] of table) {
        if (kva <= upper) return round2(base + rate * (kva - lower));
        lower = upper;
    }
    return 0;
};

// Sec. 4.d - per meter / per wiring permit issued
export const ELECTRICAL_USES = {
    residential: { label: "Residential", meter: 15, wiringPermit: 15 },
    commercial: { label: "Commercial / Industrial", meter: 60, wiringPermit: 36 },
    institutional: { label: "Institutional", meter: 30, wiringPermit: 12 },
};

// Total Electrical Fees = Sec. 4.a + 4.b + 4.c + 4.d (Sec. 4.e)
export const electricalFees = (input = {}) => {
    const connectedLoad = num(input.connectedLoad);
    const transformer = num(input.transformerCapacity);
    const poles = count(input.poles);
    const guying = count(input.guyingAttachments);
    const use = ELECTRICAL_USES[input.electricalUse] || ELECTRICAL_USES.residential;
    const meters = count(input.electricMeters);
    const wiring = count(input.wiringPermits);

    const lines = [];
    if (connectedLoad > 0)
        lines.push({ description: `Total connected load, ${connectedLoad} kVA (Sec. 4.a)`, amount: kvaFee(connectedLoad, CONNECTED_LOAD) });
    if (transformer > 0)
        lines.push({
            description: `Transformer / UPS / generator, ${transformer} kVA (Sec. 4.b)`,
            amount: kvaFee(transformer, TRANSFORMER_CAPACITY),
        });
    if (poles > 0) lines.push({ description: `Power supply pole location, ${poles} pole(s) @ P30 (Sec. 4.c.i)`, amount: poles * 30 });
    if (guying > 0) lines.push({ description: `Guying attachment, ${guying} @ P30 (Sec. 4.c.ii)`, amount: guying * 30 });
    if (meters > 0)
        lines.push({ description: `Electric meter, ${use.label}, ${meters} @ P${use.meter} (Sec. 4.d)`, amount: meters * use.meter });
    if (wiring > 0)
        lines.push({
            description: `Wiring permit issuance, ${use.label}, ${wiring} @ P${use.wiringPermit} (Sec. 4.d)`,
            amount: wiring * use.wiringPermit,
        });

    return { lines, total: round2(lines.reduce((s, l) => s + l.amount, 0)) };
};

// ---- CFEI ---------------------------------------------------------------------

// Sec. 11.e.i: one-time electrical inspection fee = 10% of Total Electrical Fees.
export const cfeiFees = (input = {}) => {
    const electrical = electricalFees(input);
    const notes = [];
    if (!electrical.lines.length) {
        notes.push("Enter the connected load (and other electrical items) to compute the inspection fee.");
        return { lines: [], total: 0, notes, basis: electrical };
    }
    const amount = round2(electrical.total * 0.1);
    return {
        lines: [
            {
                description: `Electrical inspection fee - 10% of Total Electrical Fees of ${peso(electrical.total)} (Sec. 11.e.i)`,
                amount,
            },
        ],
        total: amount,
        notes,
        basis: electrical,
    };
};

// ---- Section 11: Annual inspection ------------------------------------------

// Sec. 11.a.ii - Division A-1 / A-2, only when the owner requests it
export const RESIDENTIAL_SERVICES = [
    "Land Use Conformity",
    "Architectural Presentability",
    "Structural Stability",
    "Sanitary and Health Requirements",
    "Fire-Resistive Requirements",
];

// Sec. 11.c - Divisions C-1, C-2
export const ASSEMBLY_CLASSES = {
    first: { label: "First class cinematograph or theater", amount: 1200 },
    second: { label: "Second class cinematograph or theater", amount: 720 },
    third: { label: "Third class cinematograph or theater", amount: 520 },
    grandstand: { label: "Grandstand / bleachers, gymnasium and the like", amount: 720 },
};

// Sec. 11.b - [upper sq.m, fee]; above 1,000 sq.m adds P1,200 per 1,000 sq.m or portion
const FLOOR_AREA = [
    [100, 120],
    [200, 240],
    [350, 480],
    [500, 720],
    [750, 960],
    [1000, 1200],
];

const floorAreaFee = (area) => {
    for (const [upper, fee] of FLOOR_AREA) if (area <= upper) return fee;
    return 1200 + 1200 * Math.ceil((area - 1000) / 1000);
};

// Sec. 11.b.i/ii - per appendage: P150 up to 3 sq.m, + P50 per sq.m or fraction above
const appendageFee = (area) => 150 + 50 * Math.ceil(Math.max(0, area - 3));

// Sec. 11.f - Annual mechanical inspection, per item. Where the schedule gives
// brackets, each bracket is its own item; pick the one that applies.
export const MECHANICAL_ITEMS = [
    { code: "ref_100", label: "Refrigeration / ice plant, up to 100 tons", unit: "ton", rate: 25 },
    { code: "ref_150", label: "Refrigeration / ice plant, above 100 up to 150 tons", unit: "ton", rate: 20 },
    { code: "ref_300", label: "Refrigeration / ice plant, above 150 up to 300 tons", unit: "ton", rate: 15 },
    { code: "ref_500", label: "Refrigeration / ice plant, above 300 up to 500 tons", unit: "ton", rate: 10 },
    { code: "ref_over", label: "Refrigeration / ice plant, every ton above 500 tons", unit: "ton", rate: 5 },
    { code: "ac_window", label: "Window type air conditioner", unit: "unit", rate: 40 },
    { code: "ac_100", label: "Packaged / centralized AC, first 100 tons", unit: "ton", rate: 25 },
    { code: "ac_150", label: "Packaged / centralized AC, above 100 up to 150 tons", unit: "ton", rate: 20 },
    { code: "ac_300", label: "Packaged / centralized AC, above 150 up to 300 tons", unit: "ton", rate: 15 },
    { code: "ac_500", label: "Packaged / centralized AC, above 300 up to 500 tons", unit: "ton", rate: 10 },
    { code: "ac_over", label: "Packaged / centralized AC, every ton above 500 tons", unit: "ton", rate: 5 },
    { code: "vent_1", label: "Mechanical ventilation, up to 1 kW", unit: "unit", rate: 10 },
    { code: "vent_7", label: "Mechanical ventilation, above 1 kW to 7.5 kW", unit: "unit", rate: 50 },
    { code: "vent_over", label: "Mechanical ventilation, every kW above 7.5 kW", unit: "kW", rate: 20 },
    { code: "escalator", label: "Escalator / moving walk", unit: "unit", rate: 120 },
    { code: "funicular_kw", label: "Funicular", unit: "kW", rate: 50 },
    { code: "funicular_m", label: "Funicular, travel", unit: "lineal m", rate: 10 },
    { code: "cablecar_kw", label: "Cable car", unit: "kW", rate: 25 },
    { code: "cablecar_m", label: "Cable car, travel", unit: "lineal m", rate: 2 },
    { code: "elev_passenger", label: "Passenger elevator", unit: "unit", rate: 500 },
    { code: "elev_freight", label: "Freight elevator", unit: "unit", rate: 400 },
    { code: "elev_dumbwaiter", label: "Motor driven dumbwaiter", unit: "unit", rate: 50 },
    { code: "elev_construction", label: "Construction elevator for materials", unit: "unit", rate: 400 },
    { code: "elev_car", label: "Car elevator", unit: "unit", rate: 500 },
    { code: "elev_landing", label: "Elevator landing above the first five", unit: "landing", rate: 50 },
    { code: "boiler_7", label: "Boiler up to 7.5 kW", unit: "unit", rate: 400 },
    { code: "boiler_22", label: "Boiler 7.5 kW up to 22 kW", unit: "unit", rate: 550 },
    { code: "boiler_37", label: "Boiler 22 kW up to 37 kW", unit: "unit", rate: 600 },
    { code: "boiler_52", label: "Boiler 37 kW up to 52 kW", unit: "unit", rate: 650 },
    { code: "boiler_67", label: "Boiler 52 kW up to 67 kW", unit: "unit", rate: 800 },
    { code: "boiler_74", label: "Boiler 67 kW up to 74 kW", unit: "unit", rate: 900 },
    { code: "boiler_over", label: "Boiler, every kW above 74 kW", unit: "kW", rate: 4 },
    { code: "water_heater", label: "Pressurized water heater", unit: "unit", rate: 120 },
    { code: "sprinkler", label: "Automatic fire extinguisher / sprinkler head", unit: "head", rate: 2 },
    { code: "pump_5", label: "Water / sump / sewage pump (commercial), up to 5 kW", unit: "unit", rate: 55 },
    { code: "pump_10", label: "Water / sump / sewage pump (commercial), above 5 to 10 kW", unit: "unit", rate: 90 },
    { code: "pump_over", label: "Water / sump / sewage pump, every kW above 10 kW", unit: "kW", rate: 2 },
    { code: "gen_50", label: "Generating unit, per kW up to 50 kW", unit: "kW", rate: 15 },
    { code: "gen_100", label: "Generating unit, per kW above 50 up to 100 kW", unit: "kW", rate: 10 },
    { code: "gen_over", label: "Generating unit, every kW above 100 kW", unit: "kW", rate: 2.4 },
    { code: "gas_outlet", label: "Compressed air / vacuum / industrial gas outlet", unit: "outlet", rate: 10 },
    { code: "power_piping", label: "Power piping for gas/steam (per lineal m or cu.m, whichever is higher)", unit: "m", rate: 2 },
    { code: "ice_10", label: "Other internal combustion engine (crane, forklift, etc.), up to 10 kW", unit: "unit", rate: 100 },
    { code: "ice_over", label: "Other internal combustion engine, every kW above 10 kW", unit: "kW", rate: 3 },
    { code: "mach_half", label: "Other machinery / equipment, up to 1/2 kW", unit: "unit", rate: 8 },
    { code: "mach_1", label: "Other machinery / equipment, above 1/2 kW up to 1 kW", unit: "unit", rate: 23 },
    { code: "mach_3", label: "Other machinery / equipment, above 1 kW up to 3 kW", unit: "unit", rate: 39 },
    { code: "mach_5", label: "Other machinery / equipment, above 3 kW up to 5 kW", unit: "unit", rate: 55 },
    { code: "mach_10", label: "Other machinery / equipment, above 5 kW up to 10 kW", unit: "unit", rate: 80 },
    { code: "mach_over", label: "Other machinery / equipment, every kW above 10 kW", unit: "kW", rate: 4 },
    { code: "pressure_vessel", label: "Pressure vessel", unit: "cu.m", rate: 40 },
    { code: "conveyor", label: "Pneumatic tube / conveyor / monorail", unit: "lineal m", rate: 2.4 },
    { code: "weighing_scale", label: "Weighing scale structure", unit: "ton", rate: 30 },
    { code: "pressure_gauge", label: "Testing / calibration of pressure gauge", unit: "unit", rate: 24 },
    { code: "gas_meter", label: "Gas meter tested, proved and sealed", unit: "meter", rate: 30 },
    { code: "ride", label: "Mechanical ride (amusement centers, fairs)", unit: "unit", rate: 30 },
];

// Sec. 7 (applied by Sec. 11.g) - Annual electronics inspection
export const ELECTRONICS_ITEMS = [
    { code: "switching", label: "Switching / routing equipment, PABX, telephone systems (7.a)", unit: "port", rate: 2.4 },
    { code: "station", label: "Broadcast / communications station, cell site, call center (7.b)", unit: "location", rate: 1000 },
    { code: "dispensing", label: "ATM, vending, medical/lab and similar electronic equipment (7.c)", unit: "unit", rate: 10 },
    { code: "outlet", label: "Electronics and communications outlet (7.d)", unit: "outlet", rate: 2.4 },
    { code: "security", label: "Security, alarm, fire alarm, CCTV, sound system termination (7.e)", unit: "termination", rate: 2.4 },
    { code: "studio", label: "Studio / auditorium / theater for broadcast or recording (7.f)", unit: "location", rate: 1000 },
    { code: "tower", label: "Antenna tower / mast (7.g)", unit: "structure", rate: 1000 },
    { code: "signage", label: "Electronic signage and display system (7.h)", unit: "unit", rate: 50 },
    { code: "pole", label: "Pole (paid by pole owner) (7.i)", unit: "pole", rate: 20 },
    { code: "attachment", label: "Attachment to pole of others (7.i)", unit: "attachment", rate: 20 },
    { code: "other", label: "Other electronic device / equipment (7.j)", unit: "unit", rate: 50 },
];

const itemLines = (items, catalogue, section) => {
    const byCode = new Map(catalogue.map((i) => [i.code, i]));
    const lines = [];
    for (const { code, quantity } of Array.isArray(items) ? items : []) {
        const item = byCode.get(code);
        const qty = num(quantity);
        if (!item || qty <= 0) continue;
        lines.push({
            description: `${item.label}, ${qty} ${item.unit} @ P${item.rate} (${section})`,
            amount: round2(qty * item.rate),
        });
    }
    return lines;
};

export const annualFees = (input = {}) => {
    const lines = [];
    const notes = [];
    const group = typeof input.occupancyGroup === "string" ? input.occupancyGroup.toUpperCase() : "";

    // Building (Sec. 11.a-c)
    if (group === "A") {
        const services = (Array.isArray(input.services) ? input.services : []).filter((s) => RESIDENTIAL_SERVICES.includes(s));
        if (services.length) {
            services.forEach((s) => lines.push({ description: `${s} - inspection on owner's request (Sec. 11.a.ii)`, amount: 120 }));
        } else {
            notes.push("Group A (single detached dwellings and duplexes) is not subject to annual inspection unless the owner requests it (Sec. 11.a.i).");
        }
    } else if (group === "C") {
        const cls = ASSEMBLY_CLASSES[input.assemblyClass];
        if (cls) lines.push({ description: `${cls.label} (Sec. 11.c)`, amount: cls.amount });
        else notes.push("Group C: choose the class of theater or grandstand/gymnasium (Sec. 11.c).");
    } else if (["B", "D", "E", "F", "G", "H", "I"].includes(group)) {
        const area = num(input.floorArea);
        if (area > 0) {
            lines.push({
                description: `Building annual inspection, floor area ${area.toLocaleString("en-PH")} sq.m (Sec. 11.b)`,
                amount: floorAreaFee(area),
            });
        } else {
            notes.push("Enter the floor area to compute the building inspection fee (Sec. 11.b).");
        }
    } else if (group === "J") {
        notes.push("Group J is not listed in Sec. 11.a-c; enter the building inspection fee manually if one applies.");
    } else {
        notes.push("Choose the occupancy group to compute the building inspection fee.");
    }

    // Appendages (Sec. 11.b.i/ii)
    for (const a of Array.isArray(input.appendages) ? input.appendages : []) {
        const area = num(a?.area);
        if (area > 0) lines.push({ description: `Appendage, ${area} sq.m (Sec. 11.b.i-ii)`, amount: appendageFee(area) });
    }

    // Plumbing (Sec. 11.d)
    const plumbingUnits = count(input.plumbingUnits);
    if (plumbingUnits > 0)
        lines.push({ description: `Annual plumbing inspection, ${plumbingUnits} plumbing unit(s) @ P60 (Sec. 11.d)`, amount: plumbingUnits * 60 });

    // Electrical (Sec. 11.e.ii = Sec. 4.e)
    const electrical = electricalFees(input);
    if (electrical.lines.length) {
        lines.push({
            description: `Annual electrical inspection - same as Total Electrical Fees (Sec. 11.e.ii / 4.e)`,
            amount: electrical.total,
        });
    }

    lines.push(...itemLines(input.mechanical, MECHANICAL_ITEMS, "Sec. 11.f"));
    lines.push(...itemLines(input.electronics, ELECTRONICS_ITEMS, "Sec. 7 / 11.g"));

    return { lines, total: round2(lines.reduce((s, l) => s + l.amount, 0)), notes, basis: electrical };
};

// What the client needs to draw the calculator.
export const FEE_SCHEDULE = {
    source: "NBCDO Memorandum Circular No. 03, Series of 2016 (Annex A)",
    electricalUses: ELECTRICAL_USES,
    residentialServices: RESIDENTIAL_SERVICES,
    assemblyClasses: ASSEMBLY_CLASSES,
    mechanicalItems: MECHANICAL_ITEMS,
    electronicsItems: ELECTRONICS_ITEMS,
};
