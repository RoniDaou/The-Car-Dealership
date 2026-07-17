/** Typed API client used by browser and server-rendered frontend code. */

import { PaginatedVehicles, Vehicle, VehicleOptions } from "./types";

const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";
const INTERNAL_API_URL = process.env.API_INTERNAL_URL || "http://localhost:8000/api";

export class ApiError extends Error {
  constructor(message: string, public status?: number, public details?: unknown) {
    super(message);
    this.name = "ApiError";
  }
}

export type VehicleQuery = Record<string, string | number | boolean | undefined>;

function apiBaseUrl() {
  return typeof window === "undefined" ? INTERNAL_API_URL : PUBLIC_API_URL;
}

function toQuery(params: VehicleQuery) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return query.toString();
}

function firstError(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstError(item);
      if (found) return found;
    }
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) {
      const found = firstError(item);
      if (found) return found;
    }
  }
  return null;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(firstError(data) || `Request failed with status ${response.status}.`, response.status, data);
  }
  return data as T;
}

let csrfTokenPromise: Promise<string> | null = null;

export async function getCsrfToken(): Promise<string> {
  if (!csrfTokenPromise) {
    csrfTokenPromise = fetch(`${apiBaseUrl()}/auth/csrf/`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((response) => parseResponse<{ csrfToken: string }>(response))
      .then((data) => data.csrfToken)
      .catch((error) => {
        csrfTokenPromise = null;
        throw error;
      });
  }
  return csrfTokenPromise;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, csrf = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (csrf) headers.set("X-CSRFToken", await getCsrfToken());

  const timeout = AbortSignal.timeout(12_000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: options.cache || "no-store",
    signal,
  });
  return parseResponse<T>(response);
}

export async function getVehiclePage(
  params: VehicleQuery = {},
  signal?: AbortSignal,
): Promise<PaginatedVehicles> {
  const query = toQuery(params);
  const data = await apiRequest<PaginatedVehicles | Vehicle[]>(
    `/vehicles/${query ? `?${query}` : ""}`,
    { signal },
  );
  return Array.isArray(data)
    ? { count: data.length, next: null, previous: null, results: data }
    : data;
}

export async function getVehiclesBySlugs(slugs: string[], signal?: AbortSignal): Promise<Vehicle[]> {
  const chunks: string[][] = [];
  for (let index = 0; index < slugs.length; index += 100) chunks.push(slugs.slice(index, index + 100));
  const pages = await Promise.all(
    chunks.map((chunk) => getVehiclePage({ slugs: chunk.join(","), page_size: 100 }, signal)),
  );
  return pages.flatMap((page) => page.results);
}

export async function getAllVehicles(params: VehicleQuery = {}): Promise<Vehicle[]> {
  const pageSize = 100;
  const first = await getVehiclePage({ ...params, page: 1, page_size: pageSize });
  const vehicles = [...first.results];
  const totalPages = Math.ceil(first.count / pageSize);

  // Fetch every API page because sitemap and service selectors need the full result set.
  for (let page = 2; page <= totalPages; page += 1) {
    const result = await getVehiclePage({ ...params, page, page_size: pageSize });
    vehicles.push(...result.results);
  }
  return vehicles;
}

export function getVehicleOptions(signal?: AbortSignal): Promise<VehicleOptions> {
  return apiRequest<VehicleOptions>("/vehicles/options/", { signal });
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  try {
    return await apiRequest<Vehicle>(`/vehicles/${encodeURIComponent(slug)}/`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function submitLead(endpoint: string, payload: Record<string, unknown>) {
  return apiRequest<{ id: number; message: string }>(
    `/${endpoint}/`,
    { method: "POST", body: JSON.stringify(payload) },
    true,
  );
}

export function getStats() {
  return apiRequest<{
    total: number;
    available: number;
    makes: number;
    approved_reviews: number;
    services: number;
    average_price?: string | null;
  }>("/stats/");
}
