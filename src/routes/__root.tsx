import { TanStackDevtools } from "@tanstack/react-devtools";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type PocketBase from "pocketbase";
import Header from "../components/header";
import StoreDevtools from "../lib/demo-store-devtools";
import type { UsersResponse } from "../types/pocketbase";

/**
 * Router context type
 * Provides non-reactive auth helpers to route guards (beforeLoad)
 */
export type RouterContext = {
  /** PocketBase client instance */
  pb: PocketBase;
  /** Auth helpers for route guards */
  auth: {
    /** Check if user is currently authenticated */
    isAuthenticated: () => boolean;
    /** Get current user (or null) */
    getUser: () => UsersResponse | null;
  };
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <Header />
      <Outlet />
      <TanStackDevtools
        config={{
          position: "bottom-right",
        }}
        plugins={[
          {
            name: "Tanstack Router",
            render: <TanStackRouterDevtoolsPanel />,
          },
          StoreDevtools,
        ]}
      />
    </>
  ),
});
