import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
            <h1 className="text-2xl font-semibold text-slate-800">Page not found</h1>
            <Link to="/" className="text-sm text-blue-600 hover:underline">
                Go home
            </Link>
        </div>
    );
};

export default NotFound;
