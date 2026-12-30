import { ZodError } from "zod";

export type FieldErrors = Record<string, string[]>;

export type ActionResult<T = void> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: FieldErrors;
      code?: "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
    };

export class AppActionError extends Error {
  readonly code: "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";

  constructor(
    message: string,
    code: "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL" = "INTERNAL"
  ) {
    super(message);
    this.name = "AppActionError";
    this.code = code;
  }
}

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(
  message: string,
  options?: {
    fieldErrors?: FieldErrors;
    code?: "UNAUTHORIZED" | "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";
  }
): ActionResult<never> {
  return {
    ok: false,
    message,
    fieldErrors: options?.fieldErrors,
    code: options?.code ?? "INTERNAL",
  };
}

export function fromZodError(error: ZodError): ActionResult<never> {
  const flattened = error.flatten();
  const fieldErrors: FieldErrors = {};
  for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      fieldErrors[key] = messages.filter((m): m is string => typeof m === "string");
    }
  }
  const firstMessage =
    flattened.formErrors[0] ??
    Object.values(fieldErrors)[0]?.[0] ??
    "Please review the highlighted fields.";
  return fail(firstMessage, { fieldErrors, code: "VALIDATION" });
}

export function handleActionError(error: unknown): ActionResult<never> {
  if (error instanceof ZodError) {
    return fromZodError(error);
  }
  if (error instanceof AppActionError) {
    return fail(error.message, { code: error.code });
  }
  console.error("[ActionError]", error);
  return fail("Something went wrong on the server. Please try again.", {
    code: "INTERNAL",
  });
}
