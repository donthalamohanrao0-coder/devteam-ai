export type ErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_PHONE"
  | "NOT_FOUND"
  | "DUPLICATE_PHONE"
  | "SCHEDULE_CONFLICT"
  | "INVALID_STATE"
  | "INTERNAL_ERROR";

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ErrorMeta {
  /** DUPLICATE_PHONE */
  existingLeadId?: string;
  existingLeadName?: string;
  archived?: boolean;
  /** SCHEDULE_CONFLICT */
  conflictingVisitId?: string;
}

export interface ApiSuccess<T, M = Record<string, never>> {
  success: true;
  data: T;
  meta: M;
}

export interface ApiFailure {
  success: false;
  error: { code: ErrorCode; message: string; fields: Record<string, string> };
  meta?: ErrorMeta;
}

export type ApiResponse<T, M = Record<string, never>> = ApiSuccess<T, M> | ApiFailure;
