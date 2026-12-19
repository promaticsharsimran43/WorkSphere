import { getPasswordChecks } from "../../utils/validation";

interface PasswordRequirementsProps {
  password: string;
}

export default function PasswordRequirements({
  password,
}: PasswordRequirementsProps) {
  const checks = getPasswordChecks(password);
  const hasStartedTyping = password.length > 0;

  return (
    <div className="mt-3 space-y-2">
      {checks.map((check) => (
        <div
          key={check.label}
          className={`flex items-center gap-2 text-sm ${
            check.valid
              ? "text-green-600"
              : hasStartedTyping
                ? "text-red-500"
                : "text-gray-500"
          }`}
        >
          <span>
            {check.valid ? "✓" : hasStartedTyping ? "✗" : "○"}
          </span>
          <span>{check.label}</span>
        </div>
      ))}
    </div>
  );
}