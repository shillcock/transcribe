import { describe, expect, it } from "vitest";
import { parsePbError } from "../pb-error";

describe("PocketBase Error Parser", () => {
  it("should parse PocketBase ClientResponseError with status", () => {
    const pbError = {
      status: 400,
      message: "Validation error",
      data: {},
    };

    const result = parsePbError(pbError);

    expect(result).toEqual({
      code: "HTTP_400",
      message: "Validation error",
    });
  });

  it("should extract field-level validation errors", () => {
    const pbError = {
      status: 400,
      message: "Failed to create record",
      data: {
        data: {
          email: { code: "validation_invalid_email", message: "Invalid email" },
          password: {
            code: "validation_length_out_of_range",
            message: "Password must be at least 8 characters",
          },
        },
      },
    };

    const result = parsePbError(pbError);

    expect(result).toEqual({
      code: "HTTP_400",
      message: "Failed to create record",
      fields: {
        email: "Invalid email",
        password: "Password must be at least 8 characters",
      },
    });
  });

  it("should handle 401 unauthorized errors", () => {
    const pbError = {
      status: 401,
      message: "Invalid credentials",
      data: {},
    };

    const result = parsePbError(pbError);

    expect(result).toEqual({
      code: "HTTP_401",
      message: "Invalid credentials",
    });
  });

  it("should handle errors without message", () => {
    const pbError = {
      status: 500,
      data: {},
    };

    const result = parsePbError(pbError);

    expect(result).toEqual({
      code: "HTTP_500",
      message: "Request failed",
    });
  });

  it("should handle non-PocketBase errors", () => {
    const genericError = new Error("Network error");

    const result = parsePbError(genericError);

    expect(result).toEqual({
      code: "UNKNOWN_ERROR",
      message: "Something went wrong",
    });
  });

  it("should handle null or undefined errors", () => {
    expect(parsePbError(null)).toEqual({
      code: "UNKNOWN_ERROR",
      message: "Something went wrong",
    });

    expect(parsePbError(undefined)).toEqual({
      code: "UNKNOWN_ERROR",
      message: "Something went wrong",
    });
  });

  it("should not include fields key when no field errors exist", () => {
    const pbError = {
      status: 400,
      message: "General error",
      data: {
        data: {},
      },
    };

    const result = parsePbError(pbError);

    expect(result).toEqual({
      code: "HTTP_400",
      message: "General error",
    });
    expect(result.fields).toBeUndefined();
  });
});
