/** Browser account helpers for CSRF-protected, cookie-based authentication. */

import { ApiError, apiRequest } from "./api";

export type CustomerActivity = {
  id: number;
  type: string;
  title: string;
  status: string;
  created_at: string;
};

export type CustomerProfile = {
  id: number;
  username: string;
  email: string;
  email_verified: boolean;
  first_name: string;
  last_name: string;
  is_staff: boolean;
};

export function registerCustomer(payload: Record<string, string>) {
  return apiRequest<{ message: string }>("/auth/register/", { method: "POST", body: JSON.stringify(payload) }, true);
}

export function verifyCustomerEmail(token: string) {
  return apiRequest<{ message: string }>(
    "/auth/verify-email/",
    { method: "POST", body: JSON.stringify({ token }) },
    true,
  );
}

export function resendCustomerVerification(email: string) {
  return apiRequest<{ message: string }>(
    "/auth/verify-email/resend/",
    { method: "POST", body: JSON.stringify({ email }) },
    true,
  );
}

export function loginCustomer(username: string, password: string) {
  return apiRequest<{ message: string }>(
    "/auth/login/",
    { method: "POST", body: JSON.stringify({ username, password }) },
    true,
  );
}

export function logoutCustomer() {
  return apiRequest<{ message: string }>("/auth/logout/", { method: "POST", body: "{}" }, true);
}

export function requestPasswordReset(email: string) {
  return apiRequest<{ message: string }>(
    "/auth/password-reset/",
    { method: "POST", body: JSON.stringify({ email }) },
    true,
  );
}

export function confirmPasswordReset(uid: string, token: string, newPassword: string) {
  return apiRequest<{ message: string }>(
    "/auth/password-reset/confirm/",
    { method: "POST", body: JSON.stringify({ uid, token, new_password: newPassword }) },
    true,
  );
}

async function refreshSession() {
  return apiRequest<{ message: string }>("/auth/refresh/", { method: "POST", body: "{}" }, true);
}

export async function getCustomerProfile(): Promise<CustomerProfile> {
  try {
    return await apiRequest<CustomerProfile>("/auth/me/");
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    await refreshSession();
    return apiRequest<CustomerProfile>("/auth/me/");
  }
}

export function getCustomerActivity() {
  return apiRequest<{ items: CustomerActivity[] }>("/account/activity/");
}
