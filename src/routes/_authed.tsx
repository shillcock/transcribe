import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

/**
 * Pathless layout route for all authenticated pages
 * The underscore prefix means this route doesn't add a URL segment
 * All child routes under _authed/ will require authentication
 */
export const Route = createFileRoute("/_authed")({
  beforeLoad: ({ context, location }) => {
    // Check if user is authenticated using router context
    if (!context.auth.isAuthenticated()) {
      // Redirect to login, preserving the intended destination
      throw redirect({
        to: "/login",
        search: {
          redirect: location.href,
        },
      });
    }
  },
  component: () => <Outlet />,
});
