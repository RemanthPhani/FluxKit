export interface SuccessResponse<T> {
  readonly data: T;
}

export interface ErrorResponse {
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export function formatSuccess<T>(data: T): SuccessResponse<T> {
  return { data };
}

export function formatError(code: string, message: string): ErrorResponse {
  return { error: { code, message } };
}
