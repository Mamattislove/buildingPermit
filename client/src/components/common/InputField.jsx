const InputField = ({ label, name, type = "text", ...props }) => {
    return (
        <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
                {label}
            </span>
            <input
                name={name}
                type={type}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                {...props}
            />
        </label>
    );
};

export default InputField;
