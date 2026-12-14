import { Link, useRouteError } from "react-router-dom";

const ErrorPage = () => {
    const error = useRouteError();
    console.log(error);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
            <h1 className="text-2xl font-semibold text-slate-800">Something went wrong</h1>
            <p className="text-sm text-slate-500">
                {error?.response?.data?.msg || error?.message || "Unexpected error"}
            </p>
            <Link to="/dashboard" className="text-sm text-blue-600 hover:underline">
                Back to dashboard
            </Link>
        </div>
    );
};

export default ErrorPage;
