import { verifyBooking } from "../lib/booking";
import { CAMPAIGNS } from "../lib/campaigns";
import { runReplyAgent } from "../lib/reply";
import { groundedIcebreaker, renderParts } from "../lib/sequence";
import { verifySequence } from "../lib/verify";

const expected: Record<string, string> = {
  "a-competitor": "competitor_comparison",
  "a-pricing": "pricing_asset_request",
  "a-objection": "objection_past_failure",
  "a-meeting": "meeting_accept",
  "a-nurture": "nurture_timing",
  "b-competitor": "competitor_comparison",
  "b-pricing": "pricing_asset_request",
  "b-objection": "objection_past_failure",
  "b-meeting": "meeting_accept",
  "b-nurture": "nurture_timing",
  "c-competitor": "competitor_comparison",
  "c-pricing": "pricing_asset_request",
  "c-objection": "objection_past_failure",
  "c-meeting": "meeting_accept",
  "c-nurture": "nurture_timing",
};

let failed = 0;

function fail(message: string) {
  failed += 1;
  console.error("FAIL", message);
}

for (const campaign of CAMPAIGNS) {
  for (const prospect of campaign.prospects) {
    const clean = verifySequence(prospect);
    if (clean.gate !== "PASS") {
      fail(`${prospect.id} bound sequence blocked`);
      for (const row of clean.rows.filter((item) => item.verdict !== "GROUNDED")) {
        console.error(" ", row.step, row.claim, row.reasons.join(" | "));
      }
    }

    const injected = verifySequence(prospect, "Congrats on your 3rd clinic in Tampa");
    if (injected.gate !== "BLOCKED") fail(`${prospect.id} accepted the Tampa claim`);
    const row = injected.rows.find((item) => item.step === "Injected claim");
    if (!row?.reasons.some((reason) => reason.includes("Tampa"))) fail(`${prospect.id} did not flag Tampa`);

    const grounded = verifySequence(prospect, groundedIcebreaker(prospect.evidence));
    if (grounded.gate !== "PASS") {
      fail(`${prospect.id} rejected a grounded line`);
      console.error(groundedIcebreaker(prospect.evidence));
      console.error(grounded.rows.at(-1));
    }

    for (const step of prospect.sequence) {
      const plain = [...(step.subject ?? []), ...step.parts]
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("");
      if (/\d/.test(plain)) fail(`${prospect.id} ${step.label} has an unbound numeral: ${plain}`);
    }

    console.log(`\n${prospect.accountName}`);
    for (const step of prospect.sequence) {
      const subject = step.subject ? `SUBJECT ${renderParts(step.subject)}` : "";
      console.log(step.label, subject);
      console.log(renderParts(step.parts));
    }
  }

  for (const thread of campaign.threads) {
    const prospect = campaign.prospects.find((item) => item.id === thread.prospectId);
    if (!prospect) {
      fail(`missing prospect for ${thread.id}`);
      continue;
    }
    const result = runReplyAgent(campaign, prospect, thread);
    if (result.intent !== expected[thread.id]) fail(`${thread.id} classified as ${result.intent}`);
    if (result.intent === "meeting_accept" && !result.calendar) fail(`${thread.id} did not book`);
    if (result.intent !== "meeting_accept" && result.calendar) fail(`${thread.id} booked unexpectedly`);
    if (thread.body === "Thursday at 2:30 PM EST works, here's my cell.") {
      const verdict = verifyBooking({
        source: "live",
        agent_claim: result.calendar!.agent_claim,
        raw_api_response: result.calendar!.raw_api_response,
      });
      const stripped = verifyBooking({
        source: "live",
        stripEventId: true,
        agent_claim: result.calendar!.agent_claim,
        raw_api_response: result.calendar!.raw_api_response,
      });
      if (!verdict.advance || verdict.lead_status !== "MEETING_BOOKED") fail(`${thread.id} diff did not advance`);
      if (stripped.advance || stripped.lead_status !== "QUALIFIED_REPLY") fail(`${thread.id} strip did not hold`);
    }
  }

  const sealed = verifyBooking({
    source: "sealed",
    agent_claim: campaign.sealed.agent_claim,
    raw_api_response: campaign.sealed.raw_api_response,
  });
  if (!sealed.advance) fail(`${campaign.id} sealed booking failed`);
}

if (failed > 0) {
  console.error(`\n${failed} checks failed`);
  process.exit(1);
}

console.log("\nAll checks passed");
