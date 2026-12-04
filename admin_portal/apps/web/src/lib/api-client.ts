import type { ApiErrorBody, ApiSuccess } from "@/types/api";
import { DEV_AUTH_BYPASS, DEV_BYPASS_TOKEN } from "./dev-auth";
import { publicEnv } from "./env";
import { supabase } from "./supabase";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly errorCode: string,
    message: string,
    public readonly correlationId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isForbidden() {
    return this.statusCode === 403;
  }
}

async function send(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (DEV_AUTH_BYPASS) {
    headers.set("Authorization", `Bearer ${DEV_BYPASS_TOKEN}`);
  } else {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  try {
    return await fetch(`${publicEnv.apiBaseUrl}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the SYNJAL API. Check that the server is running.");
  }
}

async function endSession(): Promise<never> {
  await supabase.auth.signOut();
  // Deliberate full reload (we are outside React): it also clears cached query data after the session ends.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (typeof window !== "undefined") window.location.assign("/login?reason=expired");
  throw new ApiError(401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.");
}

/**
 * Calls the SYNJAL API with the user's Supabase access token. The server re-verifies everything.
 * 401: refresh the session once and retry, otherwise sign out. 403 is thrown to the caller (it may be a
 * single forbidden action, so it must not log the user out).
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<ApiSuccess<T>> {
  let res = await send(path, init);
  if (res.status === 401 && DEV_AUTH_BYPASS) {
    throw new ApiError(401, "DEV_BYPASS_REJECTED", "The API rejected the dev bypass. Start it with NODE_ENV=development and ENABLE_DEV_AUTH_BYPASS=true.");
  }
  if (res.status === 401) {
    const { error } = await supabase.auth.refreshSession();
    if (error) return endSession();
    res = await send(path, init);
    if (res.status === 401) return endSession();
  }

  const body = (await res.json().catch(() => null)) as ApiSuccess<T> | ApiErrorBody | null;
  if (!res.ok || !body || body.success === false) {
    const err = body && body.success === false ? body : null;
    throw new ApiError(
      err?.statusCode ?? res.status,
      err?.errorCode ?? "UNKNOWN_ERROR",
      err?.message ?? "Request failed",
      err?.correlationId,
    );
  }
  return body;
}
