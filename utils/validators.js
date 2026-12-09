export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function isValidPhone(phone) {
  return /^\d{9,15}$/.test(String(phone || "").replace(/\D/g, ""));
}

export function validateRequired(value, label = "This field") {
  if (!value || !String(value).trim()) {
    return `${label} is required`;
  }
  return "";
}

export function validatePassword(password) {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  return "";
}
