"use client";

interface EmailInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function EmailInput({
  id = "email",
  name = "email",
  value,
  onChange,
  onBlur,
  placeholder = "email@example.com",
  disabled = false,
  className = "",
}: EmailInputProps) {
  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="email"
      autoComplete="email"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
    />
  );
}