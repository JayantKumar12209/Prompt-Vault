import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { RegisterInput } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/layout/AuthLayout";
import { Button } from "../components/ui/Button";
import { PasswordField, TextField } from "../components/ui/Fields";
import { Alert } from "../components/ui/Feedback";
import { getErrorMessage } from "../lib/errors";
import { usePageTitle } from "../lib/hooks";
import { hasErrors, PASSWORD_MIN, validateRegister, type FieldErrors, type RegisterValues } from "../lib/validation";

export function RegisterPage() {
  usePageTitle("Create account");
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<RegisterValues>({ displayName: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors<keyof RegisterValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof RegisterValues, value: string): void => setValues((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFormError(null);
    const found = validateRegister(values);
    setErrors(found);
    if (hasErrors(found)) return;

    const input: RegisterInput = { email: values.email.trim(), password: values.password };
    const displayName = values.displayName.trim();
    if (displayName !== "") input.displayName = displayName;

    setSubmitting(true);
    try {
      await register(input);
      navigate("/", { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start organizing your prompts in a minute.">
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
        {formError && <Alert variant="error">{formError}</Alert>}
        <TextField
          label="Display name"
          optional
          autoComplete="name"
          value={values.displayName}
          onChange={(event) => set("displayName", event.target.value)}
          error={errors.displayName}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => set("email", event.target.value)}
          error={errors.email}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={values.password}
          onChange={(event) => set("password", event.target.value)}
          error={errors.password}
          hint={`At least ${PASSWORD_MIN} characters.`}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={(event) => set("confirmPassword", event.target.value)}
          error={errors.confirmPassword}
        />
        <Button type="submit" variant="primary" className="w-full" loading={submitting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
