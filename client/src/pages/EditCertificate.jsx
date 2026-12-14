import { redirect, useLoaderData, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { CertificateForm } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formToObject } from "../../utils/format";

export const loader = async ({ params }) => {
    const { data } = await customFetch.get(`/certificates/${params.id}`);
    return data;
};

export const action = async ({ request, params }) => {
    try {
        const data = formToObject(await request.formData());
        await customFetch.patch(`/certificates/${params.id}`, data);
        toast.success("Request updated");
        return redirect(`/dashboard/certificates/${params.id}`);
    } catch (error) {
        toast.error(errorMessage(error));
        return null;
    }
};

const EditCertificate = () => {
    const { certificate } = useLoaderData();
    const { options } = useOutletContext();
    return (
        <div className="space-y-4">
            <h1 className="text-xl font-semibold text-slate-800">Edit {certificate.requestNo}</h1>
            <CertificateForm options={options} certificate={certificate} submitLabel="Save changes" />
        </div>
    );
};

export default EditCertificate;
