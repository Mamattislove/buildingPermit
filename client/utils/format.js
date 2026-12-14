const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export const formatPeso = (value) => peso.format(Number(value) || 0);

export const formatDate = (value) =>
    value
        ? new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })
        : "";

export const formatDateTime = (value) =>
    value ? new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "";

// <input type="date"> wants yyyy-mm-dd
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

// Turns flat form names like "owner.lastName" or "professionals.0.name"
// into nested objects/arrays for the API.
export const formToObject = (formData) => {
    const result = {};
    for (const [key, value] of formData.entries()) {
        const parts = key.split(".");
        let node = result;
        parts.forEach((part, i) => {
            if (i === parts.length - 1) {
                node[part] = value;
            } else {
                node[part] ??= /^\d+$/.test(parts[i + 1]) ? [] : {};
                node = node[part];
            }
        });
    }
    return result;
};

export const errorMessage = (error) => error?.response?.data?.msg || "Something went wrong";

// Workflow buttons the user's role may press at the permit's current status
export const allowedActions = (workflow, permit, user) =>
    Object.entries(workflow)
        .filter(([, a]) => a.from.includes(permit.status) && a.roles.includes(user.role))
        .map(([key, a]) => ({ key, ...a }));

export const hasRole = (user, ...roles) => user.role === "admin" || roles.includes(user.role);

// "Lot 1, Blk 2, Rizal St., Brgy. Poblacion, City, Province"
export const locationText = ({ lotNo, blkNo, street, barangay, city, province }) =>
    [lotNo && `Lot ${lotNo}`, blkNo && `Blk ${blkNo}`, street, barangay && `Brgy. ${barangay}`, city, province]
        .filter(Boolean)
        .join(", ");
