export function Select({ id, label, options, className = '', ...props }) {
  const selectId = id ?? props.name;
  return (
    <div className={`form-control w-full ${className}`}>
      {label && (
        <label className="label py-1" htmlFor={selectId}>
          <span className="label-text font-medium">{label}</span>
        </label>
      )}
      <select
        id={selectId}
        className="select select-bordered min-h-11 w-full bg-base-100 text-base-content"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
