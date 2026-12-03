import { findProspect } from "@/lib/campaigns";
import { json, options, readJson } from "@/lib/http";
import { verifySequence } from "@/lib/verify";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || typeof body.prospectId !== "string") {
    return json({ error: "prospectId is required" }, 400);
  }
  const found = findProspect(body.prospectId);
  if (!found) return json({ error: "Unknown prospect" }, 404);
  const injected = typeof body.injectedClaim === "string" ? body.injectedClaim : "";
  return json(verifySequence(found.prospect, injected));
}

export function OPTIONS() {
  return options();
}
