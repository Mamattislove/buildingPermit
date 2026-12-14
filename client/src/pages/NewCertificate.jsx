import { redirect, useOutletContext, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { CertificateForm } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage, formToObject } from "../../utils/format";

export const action = async ({ request }) => {
    try {
        const data = formToObject(await request.formData());
        const { data: res } = await customFetch.post("/certificates", data);
        toast.success(`Request ${res.certificate.requestNo} filed`);
        return redirect(`/dashboard/certificates/${res.certificate._id}`);
    } catch (error) {
        toast.error(errorMessage(error));
        return null;
    }
};

const NewCertificate = () => {
    const { options } = useOutletContext();
    const [searchParams] = useSearchParams();
    const type = searchParams.get("type");
    const defaultType = options.certificate.types[type] ? type : "cfei";

    return (
        <div className="space-y-4">
            <h1 className="text-xl font-semibold text-slate-800">New Inspection / Certificate Request</h1>
            <CertificateForm key={defaultType} options={options} defaultType={defaultType} submitLabel="File request" />
        </div>
    );
};

export default NewCertificate;
