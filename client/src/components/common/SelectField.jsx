// options: array of strings, or [value, label] pairs
const SelectField = ({ label, name, options, placeholder, ...props }) => {
    return (
        <label className="block">
            {label && (
                <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
            )}
            <select
                name={name}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                {...props}
            >
                {placeholder !== undefined && <option value="">{placeholder}</option>}
                {options.map((option) => {
                    const [value, text] = Array.isArray(option) ? option : [option, option];
                    return (
                        <option key={value} value={value}>
                            {text}
                        </option>
                    );
                })}
            </select>
        </label>
    );
};

export default SelectField;
