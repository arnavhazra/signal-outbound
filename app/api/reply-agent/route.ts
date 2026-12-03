import { findThread } from "@/lib/campaigns";
import { json, options, readJson } from "@/lib/http";
import { runReplyAgent } from "@/lib/reply";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || typeof body.threadId !== "string") {
    return json({ error: "threadId is required" }, 400);
  }
  const found = findThread(body.threadId);
  if (!found) return json({ error: "Unknown thread" }, 404);
  return json(runReplyAgent(found.campaign, found.prospect, found.thread));
}

export function OPTIONS() {
  return options();
}
