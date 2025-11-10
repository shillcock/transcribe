import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { RegisterForm } from "../auth/forms/register-form";

const registerSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/register")({
  validateSearch: registerSearchSchema,
  component: RegisterPage,
});

function RegisterPage() {
  const { redirect } = Route.useSearch();

  return (
    <div className="container mx-auto max-w-md p-8">
      <RegisterForm redirectTo={redirect ?? "/"} />
      <p className="mt-4 text-center text-muted-foreground text-sm">
        Already have an account?{" "}
        <Link className="underline hover:text-primary" to="/login">
          Login here
        </Link>
      </p>
    </div>
  );
}
