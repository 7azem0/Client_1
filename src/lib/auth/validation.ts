export type RegistrationInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type LoginInput = {
  identifier: string;
  password: string;
};

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizePhone(value: string): string {
  let phone = value.replace(/[\s()-]/g, "");

  if (phone.startsWith("+20")) {
    phone = `0${phone.slice(3)}`;
  } else if (phone.startsWith("0020")) {
    phone = `0${phone.slice(4)}`;
  }

  return phone;
}

function isValidEmail(email: string): boolean {
  return (
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function isValidEgyptianPhone(phone: string): boolean {
  return /^01[0125]\d{8}$/.test(phone);
}

export function validateRegistration(
  value: unknown,
): ValidationResult<RegistrationInput> {
  if (!isRecord(value)) {
    return {
      success: false,
      errors: { form: "Invalid request body." },
    };
  }

  const fullName =
    typeof value.fullName === "string" ? value.fullName.trim() : "";

  const email =
    typeof value.email === "string"
      ? normalizeEmail(value.email)
      : "";

  const phone =
    typeof value.phone === "string"
      ? normalizePhone(value.phone)
      : "";

  const password =
    typeof value.password === "string" ? value.password : "";

  const errors: Record<string, string> = {};

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = "Name must be between 2 and 100 characters.";
  }

  if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!isValidEgyptianPhone(phone)) {
    errors.phone = "Enter a valid Egyptian mobile number.";
  }

  if (password.length < 12 || password.length > 128) {
    errors.password = "Password must be between 12 and 128 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      fullName,
      email,
      phone,
      password,
    },
  };
}

export function validateLogin(
  value: unknown,
): ValidationResult<LoginInput> {
  if (!isRecord(value)) {
    return {
      success: false,
      errors: { form: "Invalid request body." },
    };
  }

  const rawIdentifier =
    typeof value.identifier === "string"
      ? value.identifier.trim()
      : "";

  const password =
    typeof value.password === "string" ? value.password : "";

  const identifier = rawIdentifier.includes("@")
    ? normalizeEmail(rawIdentifier)
    : normalizePhone(rawIdentifier);

  const errors: Record<string, string> = {};

  if (
    !identifier ||
    identifier.length > 254 ||
    (!identifier.includes("@") &&
      !isValidEgyptianPhone(identifier)) ||
    (identifier.includes("@") && !isValidEmail(identifier))
  ) {
    errors.identifier = "Enter a valid email address or mobile number.";
  }

  if (!password || password.length > 128) {
    errors.password = "Enter a valid password.";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      identifier,
      password,
    },
  };
}