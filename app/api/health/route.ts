import { json, options } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET() {
  return json({ status: "ok", service: "signal-outbound", stages: 4 });
}

export function OPTIONS() {
  return options();
}
