import type { ErrorCode, ErrorMeta } from "@/types/api";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_PHONE: 400,
  NOT_FOUND: 404,
  DUPLICATE_PHONE: 409,
  SCHEDULE_CONFLICT: 409,
  INVALID_STATE: 409,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fields: Record<string, string> = {},
    readonly meta?: ErrorMeta,
  ) {
    super(message);
    this.name = "AppError";
  }

  get status(): number {
    return STATUS[this.code];
  }
}

export const notFound = (what: string) => new AppError("NOT_FOUND", `${what} was not found`);

export const invalid = (fields: Record<string, string>, message?: string) =>
  new AppError("VALIDATION_ERROR", message ?? "The provided information is invalid.", fields);

export const invalidState = (message: string) => new AppError("INVALID_STATE", message);
