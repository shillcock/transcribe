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

type LoginFormProps = {
  /** Optional redirect URL after successful login */
  redirectTo?: string;
};

export function LoginForm({ redirectTo = "/" }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<UiError | null>(null);
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    try {
      await login(email, password);
      // Navigate after successful login
      const targetPath = extractRedirectPath(redirectTo);
      navigate({ to: targetPath, replace: true });
    } catch (err) {
      setError(err as UiError);
    }
  };

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle>Login</CardTitle>
        <CardDescription>
          Enter your email and password to access your account
        </CardDescription>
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
              placeholder="your password"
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
        </CardContent>
        <CardFooter className="pt-2">
          <Button className="w-full" disabled={isLoading} type="submit">
            {isLoading ? "Logging in..." : "Login"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
