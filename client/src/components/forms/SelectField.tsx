import { useId, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  error?: string;
}

export function SelectField({
  label,
  options,
  error,
  className = '',
  id,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-medium text-orbit-muted">
        {label}
      </label>
      <select
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-orbit-navy/75 px-3.5 py-2.5 text-sm text-orbit-ice transition focus:border-orbit-mint/60 focus:outline-none ${
          error ? 'border-orbit-danger/70' : 'border-orbit-border'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-orbit-surface text-orbit-ice">
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
