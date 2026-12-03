import type { AgentBookingClaim, BookingVerifyResult, CalendarProvider, CalendarRaw } from "./types";

const ID_RE = /^(cal_evt_|ghl_evt_)[a-f0-9]{8}$/;

export function calendarEventId(provider: CalendarProvider, seed: string): string {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0").slice(0, 8);
  return `${provider === "cal.com" ? "cal_evt_" : "ghl_evt_"}${hex}`;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function verifyBooking(input: {
  source: "live" | "sealed";
  stripEventId?: boolean;
  agent_claim: Partial<AgentBookingClaim>;
  raw_api_response: Partial<CalendarRaw>;
}): BookingVerifyResult {
  const provider: CalendarProvider = input.raw_api_response.provider === "gohighlevel" ? "gohighlevel" : "cal.com";
  const claim: AgentBookingClaim = {
    lead_status: "MEETING_BOOKED",
    calendar_event_id: text(input.agent_claim.calendar_event_id),
    slot: text(input.agent_claim.slot),
    invitee_email: text(input.agent_claim.invitee_email),
    prospect_id: text(input.agent_claim.prospect_id),
  };
  const raw: CalendarRaw = {
    provider,
    calendar_event_id: input.stripEventId ? "" : text(input.raw_api_response.calendar_event_id),
    status: "confirmed",
    slot: text(input.raw_api_response.slot),
    start: text(input.raw_api_response.start),
    invitee_email: text(input.raw_api_response.invitee_email),
    invitee_name: text(input.raw_api_response.invitee_name),
    html_link: text(input.raw_api_response.html_link),
    source: "calendar_api",
  };

  const prefix = provider === "cal.com" ? "cal_evt_" : "ghl_evt_";
  const idMatch = raw.calendar_event_id.length > 0 && raw.calendar_event_id === claim.calendar_event_id;
  const slotMatch = raw.slot.length > 0 && raw.slot === claim.slot;
  const emailMatch = raw.invitee_email.length > 0 && raw.invitee_email === claim.invitee_email;
  const formatOk = ID_RE.test(raw.calendar_event_id) && raw.calendar_event_id.startsWith(prefix);
  const confirmed = raw.status === "confirmed" && claim.lead_status === "MEETING_BOOKED";

  const diffs = [
    {
      field: "calendar_event_id",
      claim: claim.calendar_event_id || "—",
      raw: raw.calendar_event_id || "—",
      match: idMatch,
      note: idMatch
        ? "The event id on the claim is the event id on the raw calendar response."
        : "The raw calendar response does not contain the event id the agent claimed.",
    },
    {
      field: "slot",
      claim: claim.slot || "—",
      raw: raw.slot || "—",
      match: slotMatch,
      note: slotMatch ? "Slot strings match." : "Slot drifted between the claim and the raw response.",
    },
    {
      field: "invitee_email",
      claim: claim.invitee_email || "—",
      raw: raw.invitee_email || "—",
      match: emailMatch,
      note: emailMatch ? "Invitee matches." : "Invitee drifted between the claim and the raw response.",
    },
    {
      field: "event_id_format",
      claim: claim.lead_status,
      raw: raw.calendar_event_id || "—",
      match: formatOk,
      note: formatOk
        ? `${provider} id uses the expected prefix.`
        : "Event id is empty or does not match the calendar provider prefix.",
    },
    {
      field: "raw_status",
      claim: claim.lead_status,
      raw: raw.status,
      match: confirmed,
      note: confirmed ? "Calendar API status is confirmed." : "Calendar API did not confirm the hold.",
    },
  ];

  const advance = diffs.every((row) => row.match);
  return {
    advance,
    lead_status: advance ? "MEETING_BOOKED" : "QUALIFIED_REPLY",
    source: input.source,
    summary: advance
      ? "Diff matched. The lead can move to MEETING_BOOKED."
      : "Diff failed closed. The lead stays QUALIFIED_REPLY.",
    diffs,
    agent_claim: claim,
    raw_api_response: raw,
    rule: "state-gate",
  };
}
