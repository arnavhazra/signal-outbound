import { corsHeaders, options } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { status: "ok", service: "signal-outbound", stages: 4 },
    { headers: corsHeaders },
  );
}

export function OPTIONS() {
  return options();
}
