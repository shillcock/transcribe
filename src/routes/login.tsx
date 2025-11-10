import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { LoginForm } from "../auth/forms/login-form";

const loginSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();

  return (
    <div className="container mx-auto max-w-md p-8">
      <LoginForm redirectTo={redirect ?? "/"} />
      <p className="mt-4 text-center text-muted-foreground text-sm">
        Don't have an account?{" "}
        <Link className="underline hover:text-primary" to="/register">
          Register here
        </Link>
      </p>
    </div>
  );
}
