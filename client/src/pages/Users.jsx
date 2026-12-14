// Admin: OBO staff accounts and their roles.
import { Form, redirect, useLoaderData, useNavigation, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import { Button, Card, InputField, SelectField } from "../components";
import customFetch from "../../utils/customFetch";
import { errorMessage } from "../../utils/format";

export const loader = async () => {
    try {
        const { data } = await customFetch.get("/users");
        return data;
    } catch {
        toast.error("Administrators only");
        return redirect("/dashboard");
    }
};

export const action = async ({ request }) => {
    const { intent, id, ...data } = Object.fromEntries(await request.formData());
    try {
        if (intent === "update") {
            await customFetch.patch(`/users/${id}`, data);
            toast.success("Account updated");
        } else {
            await customFetch.post("/auth/register", data);
            toast.success("Account created");
        }
    } catch (error) {
        toast.error(errorMessage(error));
    }
    return null;
};

const Users = () => {
    const { users } = useLoaderData();
    const { options } = useOutletContext();
    const navigation = useNavigation();
    const roles = Object.entries(options.roleLabels);

    return (
        <div className="space-y-6">
            <Card title="Add staff account">
                <Form method="post" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <InputField label="Full name (as printed)" name="fullName" placeholder="e.g. Engr. Juan P. Dela Cruz" required />
                    <InputField label="Position" name="position" placeholder="e.g. Municipal Building Official" />
                    <SelectField label="Role" name="role" options={roles} defaultValue="receiving" />
                    <InputField label="Email" name="email" type="email" required />
                    <InputField label="Username" name="username" required />
                    <InputField label="Password" name="password" type="password" minLength={8} required />
                    <InputField label="Confirm password" name="confirmPassword" type="password" required />
                    <div className="flex items-end">
                        <Button type="submit" className="w-full" disabled={navigation.state === "submitting"}>
                            Create account
                        </Button>
                    </div>
                </Form>
            </Card>

            <Card title={`Staff (${users.length})`}>
                <div className="space-y-2">
                    {users.map((u) => (
                        <Form
                            key={u._id}
                            method="post"
                            className="grid gap-2 border-b border-slate-100 pb-2 text-sm sm:grid-cols-[8rem_1fr_1fr_12rem_auto] sm:items-center"
                        >
                            <input type="hidden" name="id" value={u._id} />
                            <span className="font-medium text-slate-700">{u.username}</span>
                            <input name="fullName" defaultValue={u.fullName} placeholder="Full name" required className="rounded-md border border-slate-300 px-2 py-1" />
                            <input name="position" defaultValue={u.position} placeholder="Position" className="rounded-md border border-slate-300 px-2 py-1" />
                            <SelectField name="role" options={roles} defaultValue={u.role} />
                            <Button type="submit" name="intent" value="update" variant="secondary" className="py-1">
                                Save
                            </Button>
                        </Form>
                    ))}
                </div>
            </Card>
        </div>
    );
};

export default Users;
