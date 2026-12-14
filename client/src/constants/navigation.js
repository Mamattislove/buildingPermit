import { MdDashboard, MdAssignment, MdAddBox, MdPeople, MdVerified } from "react-icons/md";

// Sidebar links. `roles` limits who sees the link (admin sees everything).
export const NAV_LINKS = [
    { label: "Dashboard", path: "/dashboard", icon: MdDashboard, end: true },
    { label: "Applications", path: "/dashboard/permits", icon: MdAssignment, end: true },
    { label: "New Application", path: "/dashboard/permits/new", icon: MdAddBox, roles: ["receiving"] },
    { label: "Inspections & Certificates", path: "/dashboard/certificates", icon: MdVerified },
    { label: "Staff Accounts", path: "/dashboard/users", icon: MdPeople, roles: [] },
];
