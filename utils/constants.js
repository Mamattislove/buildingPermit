// User.role - OBO staff positions
export const USER_ROLES = {
    ADMIN: "admin",
    BUILDING_OFFICIAL: "building_official",
    RECEIVING: "receiving",
    EVALUATOR: "evaluator",
    ASSESSOR: "assessor",
    CASHIER: "cashier",
    INSPECTOR: "inspector",
};

export const ROLE_LABELS = {
    admin: "Administrator",
    building_official: "Building Official",
    receiving: "Receiving / Records",
    evaluator: "Evaluator",
    assessor: "Assessor",
    cashier: "Cashier",
    inspector: "Inspector",
};

// BuildingPermit.status - in workflow order
export const PERMIT_STATUS = {
    FILED: "filed",
    UNDER_EVALUATION: "under_evaluation",
    FOR_COMPLIANCE: "for_compliance",
    FOR_ASSESSMENT: "for_assessment",
    FOR_PAYMENT: "for_payment",
    FOR_APPROVAL: "for_approval",
    ISSUED: "issued",
    RELEASED: "released",
    DISAPPROVED: "disapproved",
    CANCELLED: "cancelled",
};

export const STATUS_LABELS = {
    filed: "Filed / Receiving",
    under_evaluation: "Under Evaluation",
    for_compliance: "For Compliance",
    for_assessment: "For Assessment",
    for_payment: "For Payment",
    for_approval: "For Approval",
    issued: "Issued",
    released: "Released",
    disapproved: "Disapproved",
    cancelled: "Cancelled",
};

export const APPLICATION_TYPES = ["New", "Renewal", "Amendatory"];

export const SCOPES_OF_WORK = [
    "New Construction",
    "Erection",
    "Addition",
    "Alteration",
    "Renovation",
    "Conversion",
    "Repair",
    "Moving",
    "Raising",
    "Demolition",
    "Accessory Building/Structure",
    "Others",
];

// Character of occupancy per PD 1096 / NBC Table
export const OCCUPANCY_GROUPS = {
    A: "Group A - Residential (Dwellings)",
    B: "Group B - Residential (Hotels, Apartments, Dormitories)",
    C: "Group C - Education and Recreation",
    D: "Group D - Institutional",
    E: "Group E - Business and Mercantile",
    F: "Group F - Industrial (Non-hazardous)",
    G: "Group G - Industrial / Storage (Hazardous)",
    H: "Group H - Assembly (less than 1,000)",
    I: "Group I - Assembly (1,000 or more)",
    J: "Group J - Agricultural / Accessory",
};

export const FORMS_OF_OWNERSHIP = [
    "Individual",
    "Partnership",
    "Corporation",
    "Cooperative",
    "Association",
    "Government",
];

// Signing professionals on the unified application form
export const PROFESSIONALS = [
    { code: "architect", label: "Architect" },
    { code: "civil", label: "Civil / Structural Engineer" },
    { code: "electrical", label: "Professional Electrical Engineer" },
    { code: "mechanical", label: "Professional Mechanical Engineer" },
    { code: "sanitary", label: "Sanitary Engineer" },
    { code: "plumbing", label: "Master Plumber" },
    { code: "electronics", label: "Electronics Engineer" },
    { code: "geodetic", label: "Geodetic Engineer" },
    { code: "inCharge", label: "In-Charge of Construction" },
];

// Technical evaluation, one per discipline
export const DISCIPLINES = [
    { code: "lineGrade", label: "Line & Grade (Geodetic)" },
    { code: "architectural", label: "Architectural" },
    { code: "structural", label: "Civil / Structural" },
    { code: "electrical", label: "Electrical" },
    { code: "mechanical", label: "Mechanical" },
    { code: "sanitary", label: "Sanitary" },
    { code: "plumbing", label: "Plumbing" },
    { code: "electronics", label: "Electronics" },
];

export const EVALUATION_STATUS = {
    PENDING: "pending",
    COMPLIANT: "compliant",
    NON_COMPLIANT: "non_compliant",
    NOT_APPLICABLE: "n/a",
};

export const REQUIREMENT_STATUS = {
    PENDING: "pending",
    SUBMITTED: "submitted",
    NOT_APPLICABLE: "n/a",
};

// Documentary checklist - edit to match your OBO's list
export const REQUIREMENTS = [
    { code: "appForm", label: "Duly accomplished Unified Application Form (notarized)" },
    { code: "tct", label: "Certified true copy of TCT / OCT" },
    { code: "deedOrLease", label: "Deed of Sale / Contract of Lease / Owner's consent (if not registered owner)" },
    { code: "taxDec", label: "Tax Declaration of lot" },
    { code: "rptReceipt", label: "Real Property Tax receipt (current year)" },
    { code: "brgyClearance", label: "Barangay Clearance" },
    { code: "zoning", label: "Locational Clearance / Zoning Certificate" },
    { code: "fsec", label: "Fire Safety Evaluation Clearance (FSEC) - BFP" },
    { code: "plans", label: "Five (5) sets of signed and sealed plans" },
    { code: "specs", label: "Technical specifications" },
    { code: "bom", label: "Bill of materials and cost estimates" },
    { code: "structuralAnalysis", label: "Structural design analysis (2 storeys and up / as required)" },
    { code: "boringTest", label: "Soil boring test (3 storeys and up / as required)" },
    { code: "ancillary", label: "Ancillary permit forms (Electrical, Sanitary, Plumbing, Mechanical, Electronics)" },
    { code: "prcIds", label: "PRC ID and PTR of signing professionals" },
    { code: "logbook", label: "Construction logbook" },
    { code: "ecc", label: "ECC / CNC from DENR (if required)" },
];

// Preset fee lines for the assessment form. Amounts are entered by the
// assessor from your LGU's fee schedule (NBC IRR Rule II / local ordinance).
export const FEE_PRESETS = [
    "Filing Fee",
    "Processing Fee",
    "Line and Grade Fee",
    "Building Permit Fee",
    "Electrical Permit Fee",
    "Mechanical Permit Fee",
    "Plumbing Permit Fee",
    "Sanitary Permit Fee",
    "Electronics Permit Fee",
    "Fencing Permit Fee",
    "Excavation / Ground Preparation Fee",
    "Demolition Permit Fee",
    "Construction Logbook",
    "Certification Fee",
];

// ---- Inspections & certificates (CFEI, Annual Inspection) -------------------

// `prefix` is used for the certificate number given on approval, e.g. CFEI-2026-00001.
export const CERTIFICATE_TYPES = {
    cfei: {
        label: "Certificate of Final Electrical Inspection",
        short: "CFEI",
        prefix: "CFEI",
    },
    annual: {
        label: "Certificate of Annual Inspection",
        short: "Annual Inspection",
        prefix: "CAI",
    },
};

// Certificate.status - in workflow order
export const CERT_STATUS = {
    FOR_INSPECTION: "for_inspection",
    FOR_CORRECTION: "for_correction",
    FOR_ASSESSMENT: "for_assessment",
    FOR_PAYMENT: "for_payment",
    FOR_APPROVAL: "for_approval",
    ISSUED: "issued",
    RELEASED: "released",
    DISAPPROVED: "disapproved",
    CANCELLED: "cancelled",
};

export const CERT_STATUS_LABELS = {
    for_inspection: "For Inspection",
    for_correction: "For Correction",
    for_assessment: "For Assessment",
    for_payment: "For Payment",
    for_approval: "For Approval",
    issued: "Issued",
    released: "Released",
    disapproved: "Disapproved",
    cancelled: "Cancelled",
};

export const INSPECTION_RESULT = {
    PASSED: "passed",
    FAILED: "failed",
};

// Fee line names for the assessment form, per the New Schedule of Fees
// (NBCDO MC No. 03, s. 2016). The calculator in utils/feeSchedule.js fills
// these in with amounts; they can also be typed by hand.
export const CERT_FEE_PRESETS = [
    "Electrical inspection fee - 10% of Total Electrical Fees (Sec. 11.e.i)",
    "Building annual inspection (Sec. 11.b)",
    "Annual plumbing inspection (Sec. 11.d)",
    "Annual electrical inspection - same as Total Electrical Fees (Sec. 11.e.ii / 4.e)",
    "Annual mechanical inspection (Sec. 11.f)",
    "Annual electronics inspection (Sec. 7 / 11.g)",
    "Other certifications (Sec. 12.h)",
];
