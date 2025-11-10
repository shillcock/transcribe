import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import type { UiError } from "../pb-error";
import { useAuth } from "../use-auth";
import { extractRedirectPath } from "../utils";

type RegisterFormProps = {
  /** Optional redirect URL after successful registration */
  redirectTo?: string;
};

export function RegisterForm({ redirectTo = "/" }: RegisterFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<UiError | null>(null);
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    // Client-side password confirmation check
    if (password !== passwordConfirm) {
      setError({
        code: "VALIDATION_ERROR",
        message: "Passwords do not match",
        fields: { passwordConfirm: "Passwords do not match" },
      });
      return;
    }

    try {
      await register(email, password);
      // Navigate after successful registration (auto-login happens in register)
      const targetPath = extractRedirectPath(redirectTo);
      navigate({ to: targetPath, replace: true });
    } catch (err) {
      setError(err as UiError);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>Register</CardTitle>
        <CardDescription>Create a new account to get started</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {/* General error message */}
          {error && !error.fields && (
            <div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
              {error.message}
            </div>
          )}

          {/* Email field */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              aria-describedby={
                error?.fields?.email ? "email-error" : undefined
              }
              aria-invalid={!!error?.fields?.email}
              disabled={isLoading}
              id="email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
            {error?.fields?.email && (
              <p className="text-destructive text-sm" id="email-error">
                {error.fields.email}
              </p>
            )}
          </div>

          {/* Password field */}
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              aria-describedby={
                error?.fields?.password ? "password-error" : undefined
              }
              aria-invalid={!!error?.fields?.password}
              disabled={isLoading}
              id="password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              type="password"
              value={password}
            />
            {error?.fields?.password && (
              <p className="text-destructive text-sm" id="password-error">
                {error.fields.password}
              </p>
            )}
          </div>

          {/* Password Confirm field */}
          <div className="space-y-2">
            <Label htmlFor="passwordConfirm">Confirm Password</Label>
            <Input
              aria-describedby={
                error?.fields?.passwordConfirm
                  ? "passwordConfirm-error"
                  : undefined
              }
              aria-invalid={!!error?.fields?.passwordConfirm}
              disabled={isLoading}
              id="passwordConfirm"
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="••••••••"
              required
              type="password"
              value={passwordConfirm}
            />
            {error?.fields?.passwordConfirm && (
              <p
                className="text-destructive text-sm"
                id="passwordConfirm-error"
              >
                {error.fields.passwordConfirm}
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="pt-2">
          <Button className="w-full" disabled={isLoading} type="submit">
            {isLoading ? "Creating account..." : "Register"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
