/**
 * Same-origin API gateway for browser requests.
 *
 * Keeping the browser on `/api` avoids cross-origin cookie problems while the
 * actual Django address remains private to the server/container network.
 */
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "content-length",
  "content-encoding",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

function backendOrigin() {
  return (process.env.BACKEND_INTERNAL_URL || "http://localhost:8000").replace(
    /\/+$/,
    "",
  );
}

function targetUrl(request: NextRequest, path: string[]) {
  const encodedPath = path
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const url = new URL(`${backendOrigin()}/api/${encodedPath}/`);
  url.search = request.nextUrl.search;
  return url;
}

function upstreamRequestHeaders(request: NextRequest) {
  const headers = new Headers(request.headers);
  for (const name of HOP_BY_HOP_HEADERS) headers.delete(name);
  headers.delete("host");
  headers.delete("accept-encoding");

  const originalHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (originalHost) headers.set("x-forwarded-host", originalHost);
  const originalClient =
    request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip");
  if (originalClient) headers.set("x-forwarded-for", originalClient);
  if (!headers.has("x-forwarded-proto"))
    headers.set("x-forwarded-proto", request.nextUrl.protocol.slice(0, -1));
  return headers;
}

function downstreamResponseHeaders(upstream: Response) {
  const headers = new Headers();
  upstream.headers.forEach((value, name) => {
    if (
      !HOP_BY_HOP_HEADERS.has(name.toLowerCase()) &&
      name.toLowerCase() !== "set-cookie"
    ) {
      headers.append(name, value);
    }
  });

  // Undici exposes individual cookies through getSetCookie; preserving them
  // separately is required for authentication and CSRF cookies to both arrive.
  const cookieHeaders = upstream.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies = cookieHeaders.getSetCookie?.() || [];
  if (cookies.length) {
    for (const cookie of cookies) headers.append("set-cookie", cookie);
  } else {
    const cookie = upstream.headers.get("set-cookie");
    if (cookie) headers.append("set-cookie", cookie);
  }
  return headers;
}

async function proxyRequest(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const method = request.method.toUpperCase();

  try {
    const upstream = await fetch(targetUrl(request, path), {
      method,
      headers: upstreamRequestHeaders(request),
      body:
        method === "GET" || method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });

    const responseHeaders = downstreamResponseHeaders(upstream);

    // Force-delete authentication cookies when the user logs out.
    if (method === "POST" && path.join("/") === "auth/logout") {
      responseHeaders.append(
        "set-cookie",
        "daou_access=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax",
      );

      responseHeaders.append(
        "set-cookie",
        "daou_refresh=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax",
      );
    }

    return new Response(method === "HEAD" ? null : upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("API gateway request failed", {
      path: request.nextUrl.pathname,
      reason: error instanceof Error ? error.message : "Unknown gateway error",
    });
    return Response.json(
      { detail: "The API service is temporarily unavailable." },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const HEAD = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
