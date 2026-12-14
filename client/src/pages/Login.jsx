import { Form, Link, redirect, useNavigation } from "react-router-dom";
import { toast } from "react-toastify";
import { InputField } from "../components";
import customFetch from "../../utils/customFetch";

export const action = async ({ request }) => {
    try {
        const formData = await request.formData();
        const data = Object.fromEntries(formData);
        await customFetch.post("/auth/login", data);
        toast.success("Login successful");
        return redirect("/dashboard");
    } catch (error) {
        toast.error(error?.response?.data?.msg || "Login failed");
        return error;
    }
};

const Login = () => {
    const navigation = useNavigation();
    const isSubmitting = navigation.state !== "idle";

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <Form
                method="post"
                className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
            >
                <div>
                    <h1 className="text-xl font-semibold text-slate-800">Building Permit System</h1>
                    <p className="text-sm text-slate-500">Office of the Building Official · staff sign in</p>
                </div>
                <InputField label="Username" name="username" required />
                <InputField
                    label="Password"
                    name="password"
                    type="password"
                    required
                />
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
                >
                    {isSubmitting ? "Signing in..." : "Sign in"}
                </button>
                <p className="text-center text-sm">
                    <Link to="/track" className="text-blue-600 hover:underline">
                        Applicant? Track your application
                    </Link>
                </p>
            </Form>
        </div>
    );
};

export default Login;
