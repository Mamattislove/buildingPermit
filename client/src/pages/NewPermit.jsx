import { redirect, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { PermitForm } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formToObject } from "../../utils/format";

export const action = async ({ request }) => {
    try {
        const data = formToObject(await request.formData());
        const { data: res } = await customFetch.post("/permits", data);
        toast.success(`Application ${res.permit.applicationNo} filed`);
        return redirect(`/dashboard/permits/${res.permit._id}`);
    } catch (error) {
        toast.error(errorMessage(error));
        return null;
    }
};

const NewPermit = () => {
    const { options } = useOutletContext();
    return (
        <div className="space-y-4">
            <h1 className="text-xl font-semibold text-slate-800">New Building Permit Application</h1>
            <PermitForm options={options} submitLabel="File application" />
        </div>
    );
};

export default NewPermit;
