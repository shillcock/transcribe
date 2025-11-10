/**
 * PocketBase error handling utilities
 */

/**
 * Structured error type for UI consumption
 */
export type UiError = {
  /** Error code (e.g., HTTP_400, HTTP_401, UNKNOWN_ERROR) */
  code: string;
  /** Human-readable error message */
  message: string;
  /** Field-level validation errors (optional) */
  fields?: Record<string, string>;
};

/**
 * Make field error messages more user-friendly
 */
function makeFieldErrorUserFriendly(field: string, message: string): string {
  const lowerMessage = message.toLowerCase();

  // Improve duplicate email error message
  if (field === "email" && lowerMessage.includes("unique")) {
    return "This email address is already registered. Please use a different email or try logging in.";
  }

  return message;
}

/**
 * Extract field-level validation errors from PocketBase error data
 */
function extractFieldErrors(data: unknown): Record<string, string> | undefined {
  const details = data as { data?: unknown } | undefined;
  const fieldData = details?.data;

  if (!fieldData || typeof fieldData !== "object") {
    return;
  }

  const fieldErrors: Record<string, string> = {};
  for (const [key, value] of Object.entries(fieldData)) {
    if (value && typeof value === "object" && "message" in value) {
      const rawMessage = String((value as { message: unknown }).message);
      fieldErrors[key] = makeFieldErrorUserFriendly(key, rawMessage);
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

/**
 * Get a user-friendly error message for authentication errors
 */
function getAuthErrorMessage(
  status: number,
  message: string | undefined
): string {
  // Check for rate limit errors first (before generic auth errors)
  const lowerMessage = message?.toLowerCase() || "";
  if (
    lowerMessage.includes("too many") ||
    lowerMessage.includes("rate limit") ||
    lowerMessage.includes("try again in")
  ) {
    return message || "Too many attempts. Please try again later.";
  }

  // Authentication errors (400/401) during login
  if (
    (status === 400 || status === 401) &&
    (lowerMessage.includes("authenticate") ||
      lowerMessage.includes("invalid") ||
      lowerMessage.includes("credentials") ||
      lowerMessage.includes("password") ||
      lowerMessage.includes("email"))
  ) {
    return "The email address or password you entered is incorrect. Please try again.";
  }

  return message || "Request failed";
}

/**
 * Check if an error is a network/connection error
 */
function isNetworkError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return (
      message.includes("fetch") ||
      message.includes("network") ||
      message.includes("connection") ||
      message.includes("failed to fetch") ||
      message.includes("networkerror") ||
      message.includes("err_network") ||
      message.includes("connection refused") ||
      message.includes("err_connection_refused")
    );
  }
  return false;
}

/**
 * Parse a PocketBase ClientResponseError into a structured UiError
 * Extracts field-level validation errors and HTTP status codes
 *
 * @param e - Unknown error object (typically from catch block)
 * @returns Structured UiError with code, message, and optional field errors
 */
export function parsePbError(e: unknown): UiError {
  // Check if this is a PocketBase ClientResponseError
  if (e && typeof e === "object" && "status" in e) {
    const pbError = e as {
      status: number;
      message?: string;
      data?: unknown;
    };

    // Status 0 typically indicates network/connection errors
    if (pbError.status === 0) {
      return {
        code: "NETWORK_ERROR",
        message:
          "Unable to connect to the server. Please check your internet connection and try again.",
      };
    }

    return {
      code: `HTTP_${pbError.status}`,
      message: getAuthErrorMessage(pbError.status, pbError.message),
      fields: extractFieldErrors(pbError.data),
    };
  }

  // Check for network/connection errors (Error instances)
  if (isNetworkError(e)) {
    return {
      code: "NETWORK_ERROR",
      message:
        "Unable to connect to the server. Please check your internet connection and try again.",
    };
  }

  // Fallback for non-PocketBase errors
  // Check if it's an Error instance and use its message
  if (e instanceof Error) {
    return {
      code: "UNKNOWN_ERROR",
      message: e.message || "Something went wrong",
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "Something went wrong",
  };
}
