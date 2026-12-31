import { useId, type InputHTMLAttributes } from 'react';

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function InputField({ label, error, className = '', id, ...props }: InputFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-medium text-orbit-muted">
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-orbit-navy/75 px-3.5 py-2.5 text-sm text-orbit-ice placeholder:text-orbit-muted/60 transition focus:border-orbit-mint/60 focus:outline-none ${
          error ? 'border-orbit-danger/70' : 'border-orbit-border'
        } ${className}`}
        {...props}
      />
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
