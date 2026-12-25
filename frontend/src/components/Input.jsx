import { forwardRef } from 'react';

export const Input = forwardRef(function Input({
  id,
  label,
  error,
  hint,
  className = '',
  inputClassName = '',
  inputMode,
  ...props
}, ref) {
  const inputId = id ?? props.name;
  return (
    <div className={`form-control w-full ${className}`}>
      {label && (
        <label className="label py-1" htmlFor={inputId}>
          <span className="label-text font-medium">{label}</span>
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        inputMode={inputMode}
        className={`input input-bordered min-h-11 w-full bg-base-100 text-base-content ${
          error ? 'input-error' : ''
        } ${inputClassName}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {hint && !error && <span className="mt-1 text-xs text-base-content/70">{hint}</span>}
      {error && <span className="mt-1 text-xs text-error" role="alert">{error}</span>}
    </div>
  );
});
