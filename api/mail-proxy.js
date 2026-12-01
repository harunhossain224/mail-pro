export const config = { runtime: "edge" };

export default async function handler(request) {
  const url = new URL(request.url);
  const rawPath = url.searchParams.get("path") || url.pathname.replace(/^\/api-mail\/?/, "");
  const cleanPath = rawPath.replace(/^\/+/, "");
  const segments = cleanPath.split("/");

  const passParams = new URLSearchParams(url.searchParams);
  passParams.delete("path");
  const qs = passParams.toString();
  const search = qs ? `?${qs}` : "";

  let targetUrl;
  if (segments[0] === "v3") {
    targetUrl = `https://api.internal.temp-mail.io/api/v3/${segments.slice(1).join("/")}${search}`;
  } else if (segments[0] === "plus") {
    targetUrl = `https://tempmail.plus/api/${segments.slice(1).join("/")}${search}`;
  } else {
    targetUrl = `https://api.mail.tm/${cleanPath}${search}`;
  }

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept",
      },
    });
  }

  const headers = {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  };
  const auth = request.headers.get("authorization");
  if (auth) headers["Authorization"] = auth;
  const ct = request.headers.get("content-type");
  if (ct) headers["Content-Type"] = ct;

  const method = request.method.toUpperCase();
  const body = method !== "GET" && method !== "HEAD" ? await request.text() : undefined;

  const upstream = await fetch(targetUrl, {
    method,
    headers,
    body: body && body.length > 0 ? body : undefined,
  });

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}