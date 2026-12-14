import { Outlet, redirect, useLoaderData } from "react-router-dom";
import customFetch from "../../utils/customFetch";
import { Sidebar } from "../components";

export const loader = async () => {
    try {
        const [{ data }, { data: options }] = await Promise.all([
            customFetch.get("/users/current-user"),
            customFetch.get("/permits/options"),
        ]);
        return { user: data.user, options };
    } catch {
        return redirect("/login");
    }
};

const DashboardLayout = () => {
    const { user, options } = useLoaderData();

    return (
        <div className="flex min-h-screen bg-slate-50">
            <Sidebar user={user} options={options} />
            <main className="min-w-0 flex-1 p-4 sm:p-6">
                <Outlet context={{ user, options }} />
            </main>
        </div>
    );
};

export default DashboardLayout;
