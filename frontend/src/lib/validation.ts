/**
 * Client-side validation for instant feedback. The limits mirror the backend's
 * Zod schemas; the server remains the source of truth and its errors are shown
 * too, so these checks only avoid pointless round-trips.
 */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export const hasErrors = (errors: object): boolean => Object.keys(errors).length > 0;

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;
export const CATEGORY_NAME_MAX = 50;
export const COLLECTION_NAME_MAX = 100;
export const COLLECTION_DESCRIPTION_MAX = 500;
export const DISPLAY_NAME_MAX = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (value === "") return "Enter your email address.";
  if (value.length > 254 || !EMAIL_PATTERN.test(value)) return "Enter a valid email address.";
  return undefined;
}

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
  const errors: FieldErrors<keyof LoginValues> = {};
  const email = validateEmail(values.email);
  if (email) errors.email = email;
  if (values.password === "") errors.password = "Enter your password.";
  return errors;
}

export interface RegisterValues extends LoginValues {
  displayName: string;
  confirmPassword: string;
}

export function validateRegister(values: RegisterValues): FieldErrors<keyof RegisterValues> {
  const errors: FieldErrors<keyof RegisterValues> = {};

  if (values.displayName.trim().length > DISPLAY_NAME_MAX) {
    errors.displayName = `Display name can be at most ${DISPLAY_NAME_MAX} characters.`;
  }

  const email = validateEmail(values.email);
  if (email) errors.email = email;

  if (values.password.length < PASSWORD_MIN) {
    errors.password = `Use at least ${PASSWORD_MIN} characters.`;
  } else if (values.password.length > PASSWORD_MAX) {
    errors.password = `Use at most ${PASSWORD_MAX} characters.`;
  }

  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export function validateCategoryName(name: string): string | undefined {
  const value = name.trim();
  if (value === "") return "Enter a category name.";
  if (value.length > CATEGORY_NAME_MAX) return `Use at most ${CATEGORY_NAME_MAX} characters.`;
  return undefined;
}

export interface CollectionValues {
  name: string;
  description: string;
}

export function validateCollection(values: CollectionValues): FieldErrors<keyof CollectionValues> {
  const errors: FieldErrors<keyof CollectionValues> = {};
  const name = values.name.trim();
  if (name === "") errors.name = "Enter a collection name.";
  else if (name.length > COLLECTION_NAME_MAX) {
    errors.name = `Use at most ${COLLECTION_NAME_MAX} characters.`;
  }
  if (values.description.trim().length > COLLECTION_DESCRIPTION_MAX) {
    errors.description = `Use at most ${COLLECTION_DESCRIPTION_MAX} characters.`;
  }
  return errors;
}
