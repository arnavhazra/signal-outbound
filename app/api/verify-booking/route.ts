import { verifyBooking } from "@/lib/booking";
import { json, options, readJson } from "@/lib/http";
import type { AgentBookingClaim, CalendarRaw } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return json({ error: "Expected a JSON body" }, 400);
  if (body.source !== "live" && body.source !== "sealed") {
    return json({ error: "source must be live or sealed" }, 400);
  }
  if (!body.agent_claim || typeof body.agent_claim !== "object" || Array.isArray(body.agent_claim)) {
    return json({ error: "agent_claim is required" }, 400);
  }
  if (!body.raw_api_response || typeof body.raw_api_response !== "object" || Array.isArray(body.raw_api_response)) {
    return json({ error: "raw_api_response is required" }, 400);
  }

  return json(
    verifyBooking({
      source: body.source,
      stripEventId: body.stripEventId === true,
      agent_claim: body.agent_claim as Partial<AgentBookingClaim>,
      raw_api_response: body.raw_api_response as Partial<CalendarRaw>,
    }),
  );
}

export function OPTIONS() {
  return options();
}
