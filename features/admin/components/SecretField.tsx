import type { AdminSecretFields } from '../types';

interface SecretFieldProps {
  name: keyof AdminSecretFields;
  label: string;
  configured: boolean;
  value: string;
  onChange: (value: string) => void;
}

export default function SecretField({
  name,
  label,
  configured,
  value,
  onChange,
}: SecretFieldProps) {
  return (
    <label className="admin-field-label">
      {label}
      <input
        name={name}
        type="password"
        autoComplete="new-password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={configured ? 'Configured - enter a new value to rotate' : 'Not configured'}
        className="admin-input"
      />
      <span className="mt-1 text-[10px] font-medium text-slate-600">
        {configured ? 'A secret is currently stored. It is never displayed.' : 'No secret stored yet.'}
      </span>
    </label>
  );
}
