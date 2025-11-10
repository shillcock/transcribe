import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "../auth/use-auth";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="container mx-auto p-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Hero Section */}
        <div className="text-center">
          <h1 className="mb-4 font-bold text-5xl">
            Welcome to PocketBase Full Stack
          </h1>
          <p className="mx-auto max-w-2xl text-muted-foreground text-xl">
            A modern full-stack application with TypeScript, React, TanStack
            Router, and PocketBase authentication
          </p>
        </div>

        {/* Auth Status */}
        {isAuthenticated ? (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle>You're Logged In!</CardTitle>
              <CardDescription>
                Welcome back,{" "}
                <span className="font-semibold">{user?.email}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Link to="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
              <Link to="/settings">
                <Button variant="outline">Settings</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Get Started</CardTitle>
              <CardDescription>
                Create an account or login to access protected features
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Link to="/login">
                <Button>Login</Button>
              </Link>
              <Link to="/register">
                <Button variant="outline">Register</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Features */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">TypeScript</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Full type safety with TypeScript throughout the entire stack
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Authentication</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Secure authentication with PocketBase, including protected
                routes and automatic token refresh
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Modern Stack</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Built with React, TanStack Router, shadcn/ui, and Tailwind CSS
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
