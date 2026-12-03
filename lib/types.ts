export type CampaignId = "a" | "b" | "c";
export type Vertical = "clinic" | "agency" | "hvac";
export type CalendarProvider = "cal.com" | "gohighlevel";
export type ReplyChannel = "email" | "linkedin" | "sms";
export type EvidenceValue = string | number | boolean;
export type Evidence = Record<string, EvidenceValue>;

export type ClaimPart =
  | { type: "text"; text: string }
  | { type: "claim"; text: string; key: string; value: EvidenceValue };

export type SequenceStep = {
  channel: ReplyChannel;
  label: string;
  subject?: ClaimPart[];
  parts: ClaimPart[];
};

export type WaterfallStep = {
  id: string;
  source: string;
  signal: string;
  latencyMs: number;
  evidenceKeys: string[];
};

export type Prospect = {
  id: string;
  campaignId: CampaignId;
  accountName: string;
  market: string;
  decisionMaker: string;
  title: string;
  email: string;
  website: string;
  badges: string[];
  waterfall: WaterfallStep[];
  evidence: Evidence;
  sequence: SequenceStep[];
};

export type ReplyThread = {
  id: string;
  prospectId: string;
  channel: ReplyChannel;
  ago: string;
  body: string;
};

export type Economics = {
  emailsSent: number;
  delivered: number;
  positiveReplies: number;
  bookedCalls: number;
  spend: number;
};

export type AgentBookingClaim = {
  lead_status: "MEETING_BOOKED";
  calendar_event_id: string;
  slot: string;
  invitee_email: string;
  prospect_id: string;
};

export type CalendarRaw = {
  provider: CalendarProvider;
  calendar_event_id: string;
  status: "confirmed";
  slot: string;
  start: string;
  invitee_email: string;
  invitee_name: string;
  html_link: string;
  source: "calendar_api";
};

export type SealedBooking = {
  label: string;
  agent_claim: AgentBookingClaim;
  raw_api_response: CalendarRaw;
};

export type Campaign = {
  id: CampaignId;
  code: "A" | "B" | "C";
  name: string;
  vertical: Vertical;
  verticalLabel: string;
  offer: string;
  icp: string[];
  channels: string[];
  calendarProvider: CalendarProvider;
  economics: Economics;
  prospects: Prospect[];
  threads: ReplyThread[];
  sealed: SealedBooking;
};

export type Intent =
  | "competitor_comparison"
  | "pricing_asset_request"
  | "objection_past_failure"
  | "meeting_accept"
  | "nurture_timing"
  | "unclassified";

export type ReplyAction =
  | "DRAFT_REPLY"
  | "SEND_ASSETS"
  | "BOOK_AND_CONFIRM"
  | "SCHEDULE_NURTURE"
  | "HOLD";

export type ProposedSlot = { label: string; iso: string };

export type ReplyAgentResult = {
  threadId: string;
  prospectId: string;
  inbound: string;
  intent: Intent;
  intentLabel: string;
  confidence: number;
  countsAsPositive: boolean;
  playbookId: string;
  playbookTitle: string;
  action: ReplyAction;
  actionLabel: string;
  rationale: string;
  draft: string;
  evidenceChecked: string[];
  matchedSpan: string;
  proposedSlots: ProposedSlot[];
  nurtureOn: string | null;
  calendar: {
    agent_claim: AgentBookingClaim;
    raw_api_response: CalendarRaw;
  } | null;
};

export type Verdict = "GROUNDED" | "UNGROUNDED" | "MISMATCH";

export type DiffRow = {
  step: string;
  claim: string;
  key: string | null;
  evidenceValue: string | null;
  verdict: Verdict;
  reasons: string[];
};

export type VerifyResult = {
  gate: "PASS" | "BLOCKED";
  summary: string;
  prospectId: string;
  accountName: string;
  grounded: number;
  blocked: number;
  rows: DiffRow[];
  checkedAt: string;
};

export type BookingDiff = {
  field: string;
  claim: string;
  raw: string;
  match: boolean;
  note: string;
};

export type BookingVerifyResult = {
  advance: boolean;
  lead_status: "MEETING_BOOKED" | "QUALIFIED_REPLY";
  source: "live" | "sealed";
  summary: string;
  diffs: BookingDiff[];
  agent_claim: AgentBookingClaim;
  raw_api_response: CalendarRaw;
  rule: "state-gate";
};

export type EconomicsView = {
  sent: number;
  delivered: number;
  positive: number;
  booked: number;
  spend: number;
  sentDelta: number;
  positiveDelta: number;
  bookedDelta: number;
  deliverability: string;
  positiveRate: string;
  costPerBooked: string;
  deliverabilityRatio: string;
  positiveRatio: string;
  costRatio: string;
};
