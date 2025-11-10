import PocketBase from "pocketbase";
import { env } from "../../env";
import type { TypedPocketBase } from "../../types/pocketbase";

/**
 * Singleton PocketBase client instance
 * Typed for full autocomplete and type safety across all collections
 */
export const pb = new PocketBase(env.VITE_PB_URL) as TypedPocketBase;

/**
 * Refresh the current authentication token
 * Should be called before token expiry to maintain session
 *
 * @throws {ClientResponseError} If refresh fails (e.g., token expired, network error)
 */
export async function refreshAuth(): Promise<void> {
  if (!pb.authStore.isValid) {
    return;
  }

  await pb.collection("users").authRefresh();
}
