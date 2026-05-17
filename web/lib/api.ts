import axios, { type AxiosError } from "axios";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_BASE_URL || "http://localhost:4000";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("url_shortener_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export type ApiFieldErrors = Record<string, string[] | undefined>;

export type ApiErrorResult =
  | { type: "network"; message: string }
  | { type: "field"; errors: ApiFieldErrors }
  | { type: "message"; message: string };

export function parseApiError(err: unknown): ApiErrorResult {
  const axiosErr = err as AxiosError<{
    message?: string;
    errors?: ApiFieldErrors;
  }>;

  if (!axiosErr.response) {
    return {
      type: "network",
      message: `Cannot reach the server at ${API_BASE_URL}. Make sure the backend is running.`,
    };
  }

  const body = axiosErr.response.data;

  if (body?.errors && Object.keys(body.errors).length > 0) {
    return { type: "field", errors: body.errors };
  }

  return {
    type: "message",
    message: body?.message ?? `Unexpected error (${axiosErr.response.status})`,
  };
}

export function getApiErrorMessage(result: ApiErrorResult): string {
  if (result.type === "field") {
    const first = Object.values(result.errors).find((v) => v?.[0]);
    return first?.[0] ?? "Validation failed";
  }
  return result.message;
}
