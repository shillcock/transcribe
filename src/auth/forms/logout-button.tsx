import { useNavigate } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { Button } from "../../components/ui/button";
import { useAuth } from "../use-auth";

type LogoutButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  /** Where to navigate after logout (default: "/") */
  redirectTo?: string;
};

export function LogoutButton({
  redirectTo = "/",
  children = "Logout",
  variant = "outline",
  ...props
}: LogoutButtonProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate({ to: redirectTo, replace: true });
  };

  return (
    <Button onClick={handleLogout} variant={variant} {...props}>
      {children}
    </Button>
  );
}
