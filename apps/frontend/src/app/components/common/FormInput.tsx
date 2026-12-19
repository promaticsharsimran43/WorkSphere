
"use client";

interface FormInputProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  className?: string;
  type?: string;
  disabled?: boolean;
  autoComplete?: string;
}

export default function FormInput({
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  className,
  type = "text",
  disabled = false,
  autoComplete,
}: FormInputProps) {
  return (
    <input
      type={type}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={placeholder}
      className={className}
      disabled={disabled}
      autoComplete={autoComplete}
    />
  );
}
