// CFEI / Annual Inspection request form - shared by New and Edit pages.
import { useState } from "react";
import { Form, Link, useNavigation } from "react-router-dom";
import { toast } from "react-toastify";
import Button from "../common/Button";
import InputField from "../common/InputField";
import SelectField from "../common/SelectField";
import Card from "../wrappers/Card";
import customFetch from "../../../utils/customFetch";
import { errorMessage } from "../../../utils/format";

const Grid = ({ children, cols = "sm:grid-cols-2 lg:grid-cols-4" }) => (
    <div className={`grid gap-4 ${cols}`}>{children}</div>
);

// Fills the owner, location and building fields from an issued permit.
const fromPermit = (permit) => ({
    owner: {
        lastName: permit.owner.lastName,
        firstName: permit.owner.firstName,
        middleInitial: permit.owner.middleInitial,
        address: permit.owner.address,
        contactNo: permit.owner.contactNo,
        email: permit.owner.email,
    },
    location: permit.location,
    building: {
        name: permit.project.title,
        occupancyGroup: permit.project.occupancyGroup,
        use: permit.project.occupancyClassified,
        numberOfStoreys: permit.project.numberOfStoreys,
        totalFloorArea: permit.project.totalFloorArea,
    },
});

const CertificateForm = ({ options, certificate = {}, defaultType, submitLabel }) => {
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";
    const cert = options.certificate;

    const [type, setType] = useState(certificate.type || defaultType || "cfei");
    const [permitNo, setPermitNo] = useState(certificate.buildingPermitNo || "");
    const [values, setValues] = useState(certificate);
    // Bumped after a lookup so the uncontrolled inputs below pick up the new values.
    const [formKey, setFormKey] = useState(0);
    const [lookingUp, setLookingUp] = useState(false);

    const lookUp = async () => {
        const no = permitNo.trim().toUpperCase();
        if (!no) return;
        setLookingUp(true);
        try {
            const { data } = await customFetch.get("/permits", { params: { search: no, limit: 5 } });
            const match = data.permits.find((p) => p.permitNo === no);
            if (!match) {
                toast.warn(`No issued permit ${no} in the system. Fill in the details manually.`);
                return;
            }
            const { data: full } = await customFetch.get(`/permits/${match._id}`);
            setValues((v) => ({ ...v, ...fromPermit(full.permit) }));
            setFormKey((k) => k + 1);
            toast.success(`Details filled from ${no}`);
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setLookingUp(false);
        }
    };

    const { owner = {}, location = {}, building = {}, electrical = {} } = values;
    const thisYear = new Date().getFullYear();

    return (
        <Form method="post" className="space-y-6">
            <Card title="Request">
                <Grid cols="sm:grid-cols-[1fr_1fr_auto]">
                    {certificate._id ? (
                        <>
                            <input type="hidden" name="type" value={type} />
                            <div>
                                <span className="mb-1 block text-sm font-medium text-slate-700">Certificate</span>
                                <div className="py-2 text-sm text-slate-800">{cert.types[type].label}</div>
                            </div>
                        </>
                    ) : (
                        <SelectField
                            label="Certificate"
                            name="type"
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            options={Object.entries(cert.types).map(([key, t]) => [key, t.label])}
                        />
                    )}
                    <InputField
                        label="Building permit no. (if any)"
                        name="buildingPermitNo"
                        placeholder="BP-2026-00001"
                        value={permitNo}
                        onChange={(e) => setPermitNo(e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm uppercase focus:border-slate-500 focus:outline-none"
                    />
                    <div className="flex items-end">
                        <Button variant="secondary" onClick={lookUp} disabled={lookingUp || !permitNo.trim()}>
                            {lookingUp ? "Looking up..." : "Fill from permit"}
                        </Button>
                    </div>
                </Grid>
            </Card>

            <div key={formKey} className="space-y-6">
                <Card title="Owner">
                    <Grid>
                        <InputField label="Last name" name="owner.lastName" defaultValue={owner.lastName} required />
                        <InputField label="First name" name="owner.firstName" defaultValue={owner.firstName} required />
                        <InputField label="M.I." name="owner.middleInitial" maxLength={3} defaultValue={owner.middleInitial} />
                        <InputField label="Contact no." name="owner.contactNo" defaultValue={owner.contactNo} />
                        <InputField label="Email" name="owner.email" type="email" defaultValue={owner.email} />
                        <div className="sm:col-span-2 lg:col-span-3">
                            <InputField label="Address" name="owner.address" defaultValue={owner.address} />
                        </div>
                    </Grid>
                </Card>

                <Card title="Location">
                    <Grid>
                        <InputField label="Lot no." name="location.lotNo" defaultValue={location.lotNo} />
                        <InputField label="Blk no." name="location.blkNo" defaultValue={location.blkNo} />
                        <InputField label="Street" name="location.street" defaultValue={location.street} />
                        <InputField label="Barangay" name="location.barangay" defaultValue={location.barangay} required />
                        <InputField
                            label="City / Municipality"
                            name="location.city"
                            defaultValue={location.city ?? options.office.lgu.replace(/^(Municipality|City) of /, "")}
                        />
                        <InputField
                            label="Province"
                            name="location.province"
                            defaultValue={location.province ?? options.office.province.replace(/^Province of /, "")}
                        />
                    </Grid>
                </Card>

                <Card title="Building">
                    <Grid>
                        <div className="sm:col-span-2">
                            <InputField
                                label="Building / project name"
                                name="building.name"
                                placeholder="e.g. Two-Storey Residential Building"
                                defaultValue={building.name}
                                required
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <SelectField
                                label="Use / character of occupancy"
                                name="building.occupancyGroup"
                                options={Object.entries(options.occupancyGroups)}
                                defaultValue={building.occupancyGroup || ""}
                                placeholder="Select..."
                            />
                        </div>
                        <InputField label="Use (specific)" name="building.use" placeholder="e.g. Single detached dwelling" defaultValue={building.use} />
                        <InputField label="No. of storeys" name="building.numberOfStoreys" type="number" min="0" defaultValue={building.numberOfStoreys} />
                        <InputField label="Total floor area (sq.m)" name="building.totalFloorArea" type="number" step="0.01" min="0" defaultValue={building.totalFloorArea} />
                    </Grid>
                </Card>

                {type === "cfei" && (
                    <Card title="Electrical Installation">
                        <Grid>
                            <InputField label="Electrical permit no." name="electrical.electricalPermitNo" defaultValue={electrical.electricalPermitNo} />
                            <InputField label="Connected load (kVA)" name="electrical.connectedLoad" type="number" step="0.01" min="0" defaultValue={electrical.connectedLoad} />
                            <InputField label="Electrical engineer in charge" name="electrical.engineerName" defaultValue={electrical.engineerName} />
                            <InputField label="PRC reg. no." name="electrical.engineerPrcNo" defaultValue={electrical.engineerPrcNo} />
                        </Grid>
                    </Card>
                )}

                {type === "annual" && (
                    <Card title="Annual Inspection">
                        <Grid>
                            <InputField
                                label="Inspection for year"
                                name="inspectionYear"
                                type="number"
                                min="2000"
                                max="2100"
                                defaultValue={values.inspectionYear ?? thisYear}
                                required
                            />
                        </Grid>
                    </Card>
                )}
            </div>

            <div className="flex justify-end gap-3">
                <Link
                    to={certificate._id ? `/dashboard/certificates/${certificate._id}` : "/dashboard/certificates"}
                    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    Cancel
                </Link>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : submitLabel}
                </Button>
            </div>
        </Form>
    );
};

export default CertificateForm;
