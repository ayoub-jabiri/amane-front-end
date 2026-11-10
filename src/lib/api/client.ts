import { API_URL } from "@/lib/constants";
import type { ApiResponse } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Calls the backend and unwraps the `{ success, message, data }` envelope. */
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new ApiError(`Request to ${path} failed`, res.status);

  const body = (await res.json()) as ApiResponse<T>;
  if (!body.success) throw new ApiError(body.message, res.status);
  return body.data;
}

/** Like `apiRequest`, but resolves to `undefined` on 404 so pages can call `notFound()`. */
export async function apiRequestOptional<T>(path: string): Promise<T | undefined> {
  try {
    return await apiRequest<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
