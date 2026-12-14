// Unified application form - shared by New and Edit pages.
import { Form, Link, useNavigation } from "react-router-dom";
import Button from "../common/Button";
import InputField from "../common/InputField";
import SelectField from "../common/SelectField";
import Card from "../wrappers/Card";
import { toDateInput } from "../../../utils/format";

const Grid = ({ children, cols = "sm:grid-cols-2 lg:grid-cols-4" }) => (
    <div className={`grid gap-4 ${cols}`}>{children}</div>
);

const PermitForm = ({ options, permit = {}, submitLabel }) => {
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";
    const { owner = {}, location = {}, project = {}, representative = {} } = permit;
    const professionalOf = (code) => permit.professionals?.find((p) => p.code === code) || {};

    return (
        <Form method="post" className="space-y-6">
            <Card title="Application">
                <Grid cols="sm:grid-cols-3">
                    <SelectField
                        label="Type of application"
                        name="applicationType"
                        options={options.applicationTypes}
                        defaultValue={permit.applicationType || "New"}
                    />
                    <SelectField
                        label="Scope of work"
                        name="scopeOfWork"
                        options={options.scopesOfWork}
                        defaultValue={permit.scopeOfWork}
                        placeholder="Select..."
                        required
                    />
                    <InputField label="If others, specify" name="scopeOthers" defaultValue={permit.scopeOthers} />
                </Grid>
            </Card>

            <Card title="Owner / Applicant">
                <Grid>
                    <InputField label="Last name" name="owner.lastName" defaultValue={owner.lastName} required />
                    <InputField label="First name" name="owner.firstName" defaultValue={owner.firstName} required />
                    <InputField label="M.I." name="owner.middleInitial" maxLength={3} defaultValue={owner.middleInitial} />
                    <InputField label="TIN" name="owner.tin" defaultValue={owner.tin} />
                    <SelectField
                        label="Form of ownership"
                        name="owner.formOfOwnership"
                        options={options.formsOfOwnership}
                        defaultValue={owner.formOfOwnership || "Individual"}
                    />
                    <InputField label="Contact no." name="owner.contactNo" defaultValue={owner.contactNo} />
                    <InputField label="Email" name="owner.email" type="email" defaultValue={owner.email} />
                    <InputField label="Address" name="owner.address" defaultValue={owner.address} />
                </Grid>
            </Card>

            <Card title="Location of Construction">
                <Grid>
                    <InputField label="Lot no." name="location.lotNo" defaultValue={location.lotNo} />
                    <InputField label="Blk no." name="location.blkNo" defaultValue={location.blkNo} />
                    <InputField label="TCT no." name="location.tctNo" defaultValue={location.tctNo} />
                    <InputField label="Tax Dec. no." name="location.taxDecNo" defaultValue={location.taxDecNo} />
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

            <Card title="Project Details">
                <div className="space-y-4">
                    <Grid cols="sm:grid-cols-2">
                        <InputField
                            label="Project title"
                            name="project.title"
                            placeholder="e.g. Proposed Two-Storey Residential Building"
                            defaultValue={project.title}
                            required
                        />
                        <SelectField
                            label="Use / character of occupancy"
                            name="project.occupancyGroup"
                            options={Object.entries(options.occupancyGroups)}
                            defaultValue={project.occupancyGroup}
                            placeholder="Select..."
                            required
                        />
                    </Grid>
                    <Grid>
                        <InputField
                            label="Occupancy classified as"
                            name="project.occupancyClassified"
                            placeholder="e.g. Single detached"
                            defaultValue={project.occupancyClassified}
                        />
                        <InputField label="No. of units" name="project.numberOfUnits" type="number" min="0" defaultValue={project.numberOfUnits} />
                        <InputField label="No. of storeys" name="project.numberOfStoreys" type="number" min="0" defaultValue={project.numberOfStoreys} />
                        <InputField label="Lot area (sq.m)" name="project.lotArea" type="number" step="0.01" min="0" defaultValue={project.lotArea} />
                        <InputField label="Total floor area (sq.m)" name="project.totalFloorArea" type="number" step="0.01" min="0" defaultValue={project.totalFloorArea} />
                        <InputField label="Estimated cost (PHP)" name="project.estimatedCost" type="number" step="0.01" min="0" defaultValue={project.estimatedCost} />
                        <InputField label="Proposed date of construction" name="project.proposedStart" type="date" defaultValue={toDateInput(project.proposedStart)} />
                        <InputField label="Expected date of completion" name="project.expectedCompletion" type="date" defaultValue={toDateInput(project.expectedCompletion)} />
                    </Grid>
                </div>
            </Card>

            <Card title="Authorized Representative">
                <Grid cols="sm:grid-cols-2">
                    <InputField label="Name" name="representative.name" defaultValue={representative.name} />
                    <InputField label="Contact no." name="representative.contactNo" defaultValue={representative.contactNo} />
                </Grid>
            </Card>

            <Card title="Design Professionals">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                        <thead className="text-left text-slate-500">
                            <tr>
                                <th className="py-2 pr-3 font-medium">Discipline</th>
                                <th className="py-2 pr-3 font-medium">Name</th>
                                <th className="py-2 pr-3 font-medium">PRC Reg. no.</th>
                                <th className="py-2 font-medium">PTR no.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {options.professionals.map(({ code, label }, i) => {
                                const pro = professionalOf(code);
                                return (
                                    <tr key={code} className="border-t border-slate-100">
                                        <td className="py-2 pr-3 text-slate-700">
                                            {label}
                                            <input type="hidden" name={`professionals.${i}.code`} value={code} />
                                        </td>
                                        <td className="py-1 pr-3">
                                            <InputField name={`professionals.${i}.name`} defaultValue={pro.name} />
                                        </td>
                                        <td className="py-1 pr-3">
                                            <InputField name={`professionals.${i}.prcNo`} defaultValue={pro.prcNo} />
                                        </td>
                                        <td className="py-1">
                                            <InputField name={`professionals.${i}.ptrNo`} defaultValue={pro.ptrNo} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>

            <div className="flex justify-end gap-3">
                <Link
                    to={permit._id ? `/dashboard/permits/${permit._id}` : "/dashboard/permits"}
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

export default PermitForm;
