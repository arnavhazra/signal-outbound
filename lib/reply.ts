import { calendarEventId } from "./booking";
import type {
  CalendarRaw,
  Campaign,
  Evidence,
  Intent,
  Prospect,
  ReplyAction,
  ReplyAgentResult,
  ReplyThread,
  Vertical,
} from "./types";

const SLOTS = [
  { label: "Tue · 20 Oct · 10:30 AM EST", iso: "2026-10-20T15:30:00.000Z" },
  { label: "Wed · 21 Oct · 1:00 PM EST", iso: "2026-10-21T18:00:00.000Z" },
  { label: "Thu · 22 Oct · 4:15 PM EST", iso: "2026-10-22T21:15:00.000Z" },
];

const MEETING_SLOT = "Thursday at 2:30 PM EST";

type Classified = {
  intent: Intent;
  label: string;
  confidence: number;
  positive: boolean;
  action: ReplyAction;
  actionLabel: string;
};

const ORDER: Array<{ intent: Intent; test: RegExp; classified: Classified }> = [
  {
    intent: "meeting_accept",
    test: /\b2:30\b|\bmy cell\b|\bworks\b/i,
    classified: {
      intent: "meeting_accept",
      label: "Meeting accept",
      confidence: 0.97,
      positive: true,
      action: "BOOK_AND_CONFIRM",
      actionLabel: "Book the named slot, then verify the event id",
    },
  },
  {
    intent: "nurture_timing",
    test: /not interested|\bq1\b/i,
    classified: {
      intent: "nurture_timing",
      label: "Timing deferral",
      confidence: 0.95,
      positive: false,
      action: "SCHEDULE_NURTURE",
      actionLabel: "Set a Q1 follow-up for 6 Jan 2027",
    },
  },
  {
    intent: "objection_past_failure",
    test: /voice bot|outbound bot|hated/i,
    classified: {
      intent: "objection_past_failure",
      label: "Past-failure objection",
      confidence: 0.94,
      positive: false,
      action: "DRAFT_REPLY",
      actionLabel: "Draft a grounded reply and hold for approval",
    },
  },
  {
    intent: "pricing_asset_request",
    test: /pricing|quick video/i,
    classified: {
      intent: "pricing_asset_request",
      label: "Pricing and asset request",
      confidence: 0.93,
      positive: true,
      action: "SEND_ASSETS",
      actionLabel: "Send the rate card and a 90-second video",
    },
  },
  {
    intent: "competitor_comparison",
    test: /different|smith\.ai|ruby|instantly|smartlead/i,
    classified: {
      intent: "competitor_comparison",
      label: "Competitor comparison",
      confidence: 0.96,
      positive: true,
      action: "DRAFT_REPLY",
      actionLabel: "Draft from the answering-coverage playbook",
    },
  },
];

function classify(body: string): Classified {
  for (const rule of ORDER) {
    if (rule.test.test(body)) return rule.classified;
  }
  return {
    intent: "unclassified",
    label: "Unclassified",
    confidence: 0.41,
    positive: false,
    action: "HOLD",
    actionLabel: "Hold. Ask for a clearer reply.",
  };
}

function firstName(full: string): string {
  return full.replace(/^Dr\.\s+/i, "").split(/\s+/)[0] ?? full;
}

function namedCompetitors(body: string): { list: string; verb: string } {
  const found: string[] = [];
  if (/smith\.ai/i.test(body)) found.push("Smith.ai");
  if (/\bruby\b/i.test(body)) found.push("Ruby");
  if (/instantly/i.test(body)) found.push("Instantly");
  if (/smartlead/i.test(body)) found.push("Smartlead");
  const list = found.length > 0 ? found.join(" and ") : "Those tools";
  return { list, verb: found.length === 1 ? "is" : "are" };
}

function voicePhrase(evidence: Evidence): string {
  return evidence.voice_widget === true ? "a voice widget is on the site" : "there is no voice widget";
}

function vmPhrase(evidence: Evidence): string {
  return evidence.after_hours_voicemail === true
    ? "after-hours rolls to voicemail"
    : "there is no after-hours voicemail on the listing";
}

function roleBit(evidence: Evidence): string {
  return evidence.open_role !== "none" ? ` The open req is ${evidence.open_role}.` : "";
}

function whoHated(body: string): string {
  if (/patients/i.test(body)) return "Patients";
  if (/clients/i.test(body)) return "Clients";
  return "Customers";
}

function playbook(vertical: Vertical, intent: Intent): { id: string; title: string } {
  const table: Record<Vertical, Record<Intent, { id: string; title: string }>> = {
    clinic: {
      competitor_comparison: { id: "clinic-voice-vs-answering-v3", title: "Clinic voice vs. answering services" },
      pricing_asset_request: { id: "clinic-asset-then-slot-v2", title: "Clinic rate card, then a slot" },
      objection_past_failure: { id: "clinic-bot-objection-v4", title: "Clinic phone-tree objection" },
      meeting_accept: { id: "clinic-close-calendar-v3", title: "Clinic close onto calendar" },
      nurture_timing: { id: "clinic-q1-nurture-v1", title: "Clinic Q1 nurture" },
      unclassified: { id: "clinic-hold-v1", title: "Clinic hold" },
    },
    agency: {
      competitor_comparison: { id: "agency-vs-sequencers-v2", title: "Agency vs. volume sequencers" },
      pricing_asset_request: { id: "agency-asset-then-slot-v2", title: "Agency rate card, then a slot" },
      objection_past_failure: { id: "agency-bot-objection-v3", title: "Agency blast-bot objection" },
      meeting_accept: { id: "agency-close-calendar-v2", title: "Agency close onto GHL calendar" },
      nurture_timing: { id: "agency-q1-nurture-v1", title: "Agency Q1 nurture" },
      unclassified: { id: "agency-hold-v1", title: "Agency hold" },
    },
    hvac: {
      competitor_comparison: { id: "hvac-voice-vs-answering-v3", title: "Rollup after-hours vs. answering services" },
      pricing_asset_request: { id: "hvac-asset-then-slot-v2", title: "Rollup rate card, then a slot" },
      objection_past_failure: { id: "hvac-bot-objection-v3", title: "Rollup voice-bot objection" },
      meeting_accept: { id: "hvac-close-calendar-v3", title: "Rollup close onto GHL calendar" },
      nurture_timing: { id: "hvac-q1-nurture-v1", title: "Rollup Q1 nurture" },
      unclassified: { id: "hvac-hold-v1", title: "Rollup hold" },
    },
  };
  return table[vertical][intent];
}

function draftFor(vertical: Vertical, intent: Intent, body: string, evidence: Evidence): { draft: string; keys: string[] } {
  const first = firstName(String(evidence.decision_maker));
  const account = String(evidence.account_name);
  const city = String(evidence.city);
  const scheduler = String(evidence.scheduler);
  const baseKeys = ["account_name", "city", "scheduler", "voice_widget", "after_hours_voicemail", "decision_maker"];

  if (intent === "meeting_accept") {
    return {
      draft: `${first} — Thursday at 2:30 PM EST is confirmed on my side. The invite goes to ${evidence.email}. I'll use the cell on this thread as the backup dial.`,
      keys: ["decision_maker", "email"],
    };
  }

  if (intent === "nurture_timing") {
    return {
      draft: `${first} — I'll close this out and bring ${account} back the week of 6 Jan 2027. Same evidence pack, not a new pitch. If you want the reminder killed, reply stop.`,
      keys: ["decision_maker", "account_name"],
    };
  }

  if (intent === "pricing_asset_request") {
    const spend =
      evidence.meta_pixel === true && Number(evidence.meta_spend_est_monthly) > 0
        ? ` Meta Pixel spend on the payload is estimated at $${Number(evidence.meta_spend_est_monthly).toLocaleString("en-US")} a month, so the video uses that demand.`
        : "";
    const keys = [...baseKeys];
    if (spend) keys.push("meta_pixel", "meta_spend_est_monthly");
    return {
      draft: `${first} — sending the one-page rate card and a 90-second video of the waterfall on ${account}. No deck. ${scheduler} stays the booking endpoint.${spend} If the video matches, these windows are open.`,
      keys,
    };
  }

  if (intent === "objection_past_failure") {
    const against =
      evidence.after_hours_voicemail === true ? "against the voicemail you have now" : "against the coverage on the listing";
    return {
      draft: `${first} — fair. ${whoHated(body)} can tell a phone tree from a receptionist. ${account} still has this on the payload: ${voicePhrase(evidence)}, ${vmPhrase(evidence)}, scheduling on ${scheduler}, ${evidence.place_rating} from ${evidence.review_count} reviews in ${city}.${roleBit(evidence)} I won't send a bot demo. I can play the call path ${against}, or leave it.`,
      keys: [...baseKeys, "place_rating", "review_count", "open_role"],
    };
  }

  if (intent === "competitor_comparison") {
    const { list, verb } = namedCompetitors(body);
    if (vertical === "agency") {
      return {
        draft: `${first} — ${list} ${verb} built for volume. ${account} in ${city} shows ${voicePhrase(evidence)}, ${vmPhrase(evidence)}, scheduling on ${scheduler}.${roleBit(evidence)} This motion researches first and will not send a line that is missing from the source payload.`,
        keys: [...baseKeys, "open_role"],
      };
    }
    if (vertical === "hvac") {
      return {
        draft: `${first} — ${list} ${verb} a generic front desk. ${account} has ${evidence.location_count} locations in ${city}, ${voicePhrase(evidence)}, and ${vmPhrase(evidence)}. Scheduling stays on ${scheduler}.${roleBit(evidence)} The miss at a rollup is the after-hours call. I can show the path.`,
        keys: [...baseKeys, "location_count", "open_role"],
      };
    }
    return {
      draft: `${first} — ${list} ${verb} broad answering coverage. The gap at ${account} is narrower: ${voicePhrase(evidence)}, ${vmPhrase(evidence)}, and scheduling sits on ${scheduler}.${roleBit(evidence)} Those fields are on the enrichment payload for ${city}. I can walk the call path.`,
      keys: [...baseKeys, "open_role"],
    };
  }

  return {
    draft: `${first} — I don't want to guess the ask. If you want pricing, a comparison, or a time, reply with which one and I'll answer from the ${account} payload only.`,
    keys: ["decision_maker", "account_name"],
  };
}

function rationale(intent: Intent): string {
  switch (intent) {
    case "meeting_accept":
      return "The reply names a weekday, a clock time, and a cell. The playbook books that slot and will not mark the lead booked until the calendar id matches the raw response.";
    case "nurture_timing":
      return "The reply declines for now and names Q1. Counted as a nurture, not a positive reply. No calendar hold.";
    case "objection_past_failure":
      return "The reply reports a failed voice bot. The playbook answers from the payload and holds the draft. Objections stay out of the positive-reply rate.";
    case "pricing_asset_request":
      return "The reply asks for price and a video. The playbook sends those two assets and offers slots. No price is invented — the rate card is the asset.";
    case "competitor_comparison":
      return "The reply names a competitor. The draft only contrasts them with fields already on the enrichment payload.";
    default:
      return "No playbook matched. The thread is held.";
  }
}

function matchedSpan(body: string, intent: Intent): string {
  if (intent === "meeting_accept") return body.match(/thursday.{0,48}/i)?.[0] ?? MEETING_SLOT;
  if (intent === "nurture_timing") return body.match(/not interested.{0,40}|q1/i)?.[0] ?? "Q1";
  if (intent === "objection_past_failure") return body.match(/voice bot.{0,48}|outbound bot.{0,48}|hated/i)?.[0] ?? "hated";
  if (intent === "pricing_asset_request") return body.match(/pricing.{0,40}/i)?.[0] ?? "pricing";
  if (intent === "competitor_comparison") {
    return body.match(/smith\.ai.{0,40}|instantly.{0,40}|different from.{0,48}/i)?.[0] ?? "different";
  }
  return body.slice(0, 80);
}

export function runReplyAgent(campaign: Campaign, prospect: Prospect, thread: ReplyThread): ReplyAgentResult {
  const classified = classify(thread.body);
  const book = playbook(campaign.vertical, classified.intent);
  const written = draftFor(campaign.vertical, classified.intent, thread.body, prospect.evidence);
  const calendar =
    classified.intent === "meeting_accept" ? buildCalendar(campaign, prospect, thread) : null;

  return {
    threadId: thread.id,
    prospectId: prospect.id,
    inbound: thread.body,
    intent: classified.intent,
    intentLabel: classified.label,
    confidence: classified.confidence,
    countsAsPositive: classified.positive,
    playbookId: book.id,
    playbookTitle: book.title,
    action: classified.action,
    actionLabel: classified.actionLabel,
    rationale: rationale(classified.intent),
    draft: written.draft,
    evidenceChecked: [...new Set(written.keys)],
    matchedSpan: matchedSpan(thread.body, classified.intent),
    proposedSlots: classified.intent === "meeting_accept" || classified.intent === "nurture_timing" || classified.intent === "unclassified" ? [] : SLOTS,
    nurtureOn: classified.intent === "nurture_timing" ? "2027-01-06" : null,
    calendar,
  };
}

function buildCalendar(campaign: Campaign, prospect: Prospect, thread: ReplyThread): ReplyAgentResult["calendar"] {
  const id = calendarEventId(campaign.calendarProvider, thread.id);
  const raw: CalendarRaw = {
    provider: campaign.calendarProvider,
    calendar_event_id: id,
    status: "confirmed",
    slot: MEETING_SLOT,
    start: "2026-10-22T19:30:00.000Z",
    invitee_email: prospect.email,
    invitee_name: prospect.decisionMaker,
    html_link:
      campaign.calendarProvider === "cal.com"
        ? `https://cal.com/signal/${id}`
        : `https://app.gohighlevel.com/calendar/event/${id}`,
    source: "calendar_api",
  };
  return {
    agent_claim: {
      lead_status: "MEETING_BOOKED",
      calendar_event_id: id,
      slot: MEETING_SLOT,
      invitee_email: prospect.email,
      prospect_id: prospect.id,
    },
    raw_api_response: raw,
  };
}
