function allowedOrigins() {
  return (process.env.SIGNAL_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function corsHeaders(origin?: string | null): HeadersInit {
  const allowed = origin ? allowedOrigins().includes(origin) : false;
  return {
    ...(allowed && origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export function json(body: unknown, status = 200, origin?: string | null): Response {
  return Response.json(body, { status, headers: corsHeaders(origin) });
}

export function options(origin?: string | null): Response {
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}
