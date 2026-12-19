
export const validateUsername = (username: string): string => {
  if (!username.trim()) return "Username is required.";
  if (username.trim().length < 3) {
    return "Username must contain at least 3 characters.";
  }
  return "";
};

export const validateEmail = (email: string): string => {
  if (!email.trim()) return "Email is required.";

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  if (!emailRegex.test(email.trim())) {
    return "Please enter a valid email address.";
  }

  return "";
};

export const getPasswordChecks = (password: string) => [
  {
    label: "At least 8 characters",
    valid: password.length >= 8,
  },
  {
    label: "One uppercase letter (A-Z)",
    valid: /[A-Z]/.test(password),
  },
  {
    label: "One lowercase letter (a-z)",
    valid: /[a-z]/.test(password),
  },
  {
    label: "One number (0-9)",
    valid: /[0-9]/.test(password),
  },
  {
    label: "One special character",
    valid: /[^A-Za-z0-9\s]/.test(password),
  },
];

export const validatePassword = (password: string): string => {
  if (!password) return "Password is required.";

  return getPasswordChecks(password).every((check) => check.valid)
    ? ""
    : "Password does not meet all requirements.";
};

export const validateConfirmPassword = (
  password: string,
  confirmPassword: string
): string => {
  if (!confirmPassword) return "Please confirm your password.";

  return password === confirmPassword
    ? ""
    : "Passwords do not match.";
};
