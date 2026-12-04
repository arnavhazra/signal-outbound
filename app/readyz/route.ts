import { json } from "@/lib/http";
import { CAMPAIGNS } from "@/lib/campaigns";

export function GET() {
  const prospects = CAMPAIGNS.reduce((sum, campaign) => sum + campaign.prospects.length, 0);
  const threads = CAMPAIGNS.reduce((sum, campaign) => sum + campaign.threads.length, 0);
  const ready = CAMPAIGNS.length > 0 && prospects > 0 && threads > 0;
  return json({
    status: ready ? "ready" : "not_ready",
    checks: { campaigns: CAMPAIGNS.length, prospects, threads },
  }, ready ? 200 : 503);
}
