import {
    createBrowserRouter,
    redirect,
    RouterProvider,
} from "react-router-dom";
import HomeLayout from "./pages/HomeLayout";
import Login, { action as loginAction } from "./pages/Login";
import DashboardLayout, {
    loader as dashboardLayoutLoader,
} from "./pages/DashboardLayout";
import ErrorPage from "./pages/ErrorPage";
import NotFound from "./pages/NotFound";

// Each dashboard page is lazy-loaded so it ships as its own chunk.
const page = (importer) => () =>
    importer().then((m) => ({
        Component: m.default,
        loader: m.loader,
        action: m.action,
    }));

const router = createBrowserRouter([
    {
        path: "/",
        element: <HomeLayout />,
        errorElement: <ErrorPage />,
        children: [
            { index: true, loader: () => redirect("/login") },
            { path: "login", element: <Login />, action: loginAction },
            { path: "track", lazy: page(() => import("./pages/Track")) },
            { path: "*", element: <NotFound /> },
        ],
    },
    {
        id: "dashboard",
        path: "/dashboard",
        element: <DashboardLayout />,
        loader: dashboardLayoutLoader,
        errorElement: <ErrorPage />,
        children: [
            { index: true, lazy: page(() => import("./pages/Dashboard")) },
            { path: "permits", lazy: page(() => import("./pages/Permits")) },
            { path: "permits/new", lazy: page(() => import("./pages/NewPermit")) },
            { path: "permits/:id", lazy: page(() => import("./pages/PermitDetails")) },
            { path: "permits/:id/edit", lazy: page(() => import("./pages/EditPermit")) },
            { path: "users", lazy: page(() => import("./pages/Users")) },
        ],
    },
    {
        // Printable forms, outside the dashboard layout
        path: "/print/:kind/:id",
        lazy: page(() => import("./pages/PrintPermit")),
        errorElement: <ErrorPage />,
    },
]);

const App = () => <RouterProvider router={router} />;

export default App;
