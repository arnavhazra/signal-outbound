import type { Evidence, WaterfallStep } from "./types";

export const BADGES = {
  voice: "No Voice Widget Detected",
  ghl: "Uses GoHighLevel",
  calendly: "Calendly Free Tier",
  meta: "Meta Pixel Active — $8k+/mo est spend",
  hiring: "Hiring Front Desk / Closer",
} as const;

export function badgesFor(evidence: Evidence): string[] {
  const badges: string[] = [];
  if (evidence.voice_widget === false) badges.push(BADGES.voice);
  if (evidence.ghl_detected === true) badges.push(BADGES.ghl);
  if (evidence.scheduler === "Calendly Free Tier") badges.push(BADGES.calendly);
  if (evidence.meta_pixel === true && Number(evidence.meta_spend_est_monthly) >= 8000) {
    badges.push(BADGES.meta);
  }
  if (typeof evidence.open_role === "string" && /front desk|closer|coordinator|csr/i.test(evidence.open_role)) {
    badges.push(BADGES.hiring);
  }
  return badges;
}

export function buildWaterfall(evidence: Evidence, latencies: number[]): WaterfallStep[] {
  const hiring =
    evidence.open_role === "none"
      ? "No front-desk or closer req on the boards"
      : `${evidence.open_role} · posted ${evidence.role_age_days}d ago`;
  const mx = evidence.mx_verified === true ? "MX pass" : "MX fail";

  return [
    {
      id: "places",
      source: "Google Places API",
      signal: `${evidence.place_rating} · ${evidence.review_count} reviews · ${evidence.primary_category} · ${evidence.city}, ${evidence.state}`,
      latencyMs: latencies[0] ?? 0,
      evidenceKeys: ["place_rating", "review_count", "primary_category", "city", "state", "location_count"],
    },
    {
      id: "fingerprint",
      source: "Website Tech Stack Fingerprint",
      signal: `${evidence.website} · ${badgesFor(evidence).join(" · ")}`,
      latencyMs: latencies[1] ?? 0,
      evidenceKeys: ["website", "voice_widget", "ghl_detected", "scheduler", "meta_pixel", "meta_spend_est_monthly"],
    },
    {
      id: "hiring",
      source: "Hiring Signal Scraper",
      signal: hiring,
      latencyMs: latencies[2] ?? 0,
      evidenceKeys: ["open_role", "role_age_days"],
    },
    {
      id: "mx",
      source: "Decision Maker DNS/MX Verified Email",
      signal: `${evidence.email} · ${mx} · ${evidence.decision_maker}`,
      latencyMs: latencies[3] ?? 0,
      evidenceKeys: ["email", "mx_verified", "decision_maker", "decision_maker_title"],
    },
  ];
}
