import { createFileRoute, Link } from "@tanstack/react-router";
import { LogoutButton } from "../../auth/forms/logout-button";
import { useAuth } from "../../auth/use-auth";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

export const Route = createFileRoute("/_authed/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="container mx-auto max-w-4xl p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-bold text-3xl">Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/settings">
            <Button variant="outline">Settings</Button>
          </Link>
          <LogoutButton redirectTo="/login" />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Welcome Card */}
        <Card>
          <CardHeader>
            <CardTitle>Welcome Back!</CardTitle>
            <CardDescription>You're successfully logged in</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Logged in as: <span className="font-semibold">{user?.email}</span>
            </p>
          </CardContent>
        </Card>

        {/* Quick Links Card */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>Navigate to different sections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to="/settings">
              <Button className="w-full justify-start" variant="ghost">
                Account Settings
              </Button>
            </Link>
            <Link to="/">
              <Button className="w-full justify-start" variant="ghost">
                Home Page
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Info Card */}
      <Card className="mt-6 border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-sm">Protected Route</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-xs">
            This is a protected route. Only authenticated users can access this
            page. Try visiting{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              /dashboard
            </code>{" "}
            in an incognito window - you'll be redirected to login!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
