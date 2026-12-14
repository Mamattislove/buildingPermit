import { redirect, useLoaderData, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { PermitForm } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formToObject } from "../../utils/format";

export const loader = async ({ params }) => {
    const { data } = await customFetch.get(`/permits/${params.id}`);
    return data;
};

export const action = async ({ request, params }) => {
    try {
        const data = formToObject(await request.formData());
        await customFetch.patch(`/permits/${params.id}`, data);
        toast.success("Application updated");
        return redirect(`/dashboard/permits/${params.id}`);
    } catch (error) {
        toast.error(errorMessage(error));
        return null;
    }
};

const EditPermit = () => {
    const { permit } = useLoaderData();
    const { options } = useOutletContext();
    return (
        <div className="space-y-4">
            <h1 className="text-xl font-semibold text-slate-800">Edit {permit.applicationNo}</h1>
            <PermitForm options={options} permit={permit} submitLabel="Save changes" />
        </div>
    );
};

export default EditPermit;
