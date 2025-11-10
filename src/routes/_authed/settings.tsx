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

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="container mx-auto max-w-2xl p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-bold text-3xl">Settings</h1>
        <Link to="/dashboard">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>

      <div className="space-y-6">
        {/* Account Info */}
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>
              Your account details and authentication status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Email:</span>
              <span className="text-muted-foreground text-sm">
                {user?.email}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">User ID:</span>
              <span className="font-mono text-muted-foreground text-sm">
                {user?.id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Email Verified:</span>
              <span className="text-muted-foreground text-sm">
                {user?.verified ? "Yes" : "No"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">Username:</span>
              <span className="text-muted-foreground text-sm">
                {user?.username || "Not set"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Account Actions</CardTitle>
            <CardDescription>
              Manage your account and authentication
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Sign Out</p>
                <p className="text-muted-foreground text-xs">
                  End your current session
                </p>
              </div>
              <LogoutButton redirectTo="/login" />
            </div>
          </CardContent>
        </Card>

        {/* Protected Route Info */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-sm">Protected Route</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              This is a protected route under{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /_authed
              </code>
              . Only authenticated users can access this page. If you weren't
              logged in, you would have been redirected to the login page.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
