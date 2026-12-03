import { buildSequence } from "./sequence";
import { badgesFor, buildWaterfall } from "./signals";
import type {
  Campaign,
  CampaignId,
  Evidence,
  Prospect,
  ReplyThread,
  SealedBooking,
  Vertical,
} from "./types";

type Seed = {
  id: string;
  account_name: string;
  website: string;
  city: string;
  state: string;
  secondary_city?: string;
  location_count: number;
  place_rating: number;
  review_count: number;
  primary_category: string;
  open_role: string;
  role_age_days: number;
  after_hours_voicemail: boolean;
  voice_widget: boolean;
  scheduler: string;
  meta_pixel: boolean;
  meta_spend_est_monthly: number;
  ghl_detected: boolean;
  decision_maker: string;
  decision_maker_title: string;
  email: string;
  mx_verified: boolean;
  motion?: string;
  latencies: [number, number, number, number];
};

function toEvidence(seed: Seed): Evidence {
  const evidence: Evidence = {
    account_name: seed.account_name,
    website: seed.website,
    city: seed.city,
    state: seed.state,
    location_count: seed.location_count,
    place_rating: seed.place_rating,
    review_count: seed.review_count,
    primary_category: seed.primary_category,
    open_role: seed.open_role,
    role_age_days: seed.role_age_days,
    after_hours_voicemail: seed.after_hours_voicemail,
    voice_widget: seed.voice_widget,
    scheduler: seed.scheduler,
    meta_pixel: seed.meta_pixel,
    meta_spend_est_monthly: seed.meta_spend_est_monthly,
    ghl_detected: seed.ghl_detected,
    decision_maker: seed.decision_maker,
    decision_maker_title: seed.decision_maker_title,
    email: seed.email,
    mx_verified: seed.mx_verified,
  };
  if (seed.secondary_city) evidence.secondary_city = seed.secondary_city;
  if (seed.motion) evidence.motion = seed.motion;
  return evidence;
}

function materialize(campaignId: CampaignId, vertical: Vertical, seed: Seed): Prospect {
  const evidence = toEvidence(seed);
  return {
    id: seed.id,
    campaignId,
    accountName: seed.account_name,
    market: `${seed.city}, ${seed.state}`,
    decisionMaker: seed.decision_maker,
    title: seed.decision_maker_title,
    email: seed.email,
    website: seed.website,
    badges: badgesFor(evidence),
    waterfall: buildWaterfall(evidence, seed.latencies),
    evidence,
    sequence: buildSequence(evidence, vertical),
  };
}

const clinicSeeds: Seed[] = [
  {
    id: "apex-regenerative",
    account_name: "Apex Regenerative",
    website: "apexregen.com",
    city: "Austin",
    state: "TX",
    location_count: 1,
    place_rating: 4.8,
    review_count: 142,
    primary_category: "Regenerative medicine clinic",
    open_role: "Patient Care Coordinator",
    role_age_days: 12,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "Calendly Free Tier",
    meta_pixel: true,
    meta_spend_est_monthly: 8000,
    ghl_detected: false,
    decision_maker: "Sarah Chen",
    decision_maker_title: "Clinic Director",
    email: "sarah.chen@apexregen.com",
    mx_verified: true,
    latencies: [118, 264, 812, 143],
  },
  {
    id: "solstice-peptide",
    account_name: "Solstice Peptide Studio",
    website: "solsticepeptide.com",
    city: "Scottsdale",
    state: "AZ",
    location_count: 1,
    place_rating: 4.6,
    review_count: 89,
    primary_category: "Peptide clinic",
    open_role: "Front Desk Closer",
    role_age_days: 9,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "GoHighLevel Calendar",
    meta_pixel: false,
    meta_spend_est_monthly: 0,
    ghl_detected: true,
    decision_maker: "Maya Ellison",
    decision_maker_title: "Founder",
    email: "maya@solsticepeptide.com",
    mx_verified: true,
    latencies: [132, 301, 690, 188],
  },
  {
    id: "northstar-wellness",
    account_name: "Northstar Wellness Example",
    website: "northstar.example.com",
    city: "Miami",
    state: "FL",
    secondary_city: "Fort Lauderdale",
    location_count: 2,
    place_rating: 4.9,
    review_count: 210,
    primary_category: "Regenerative medicine clinic",
    open_role: "Front Desk Coordinator",
    role_age_days: 21,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "Calendly Free Tier",
    meta_pixel: true,
    meta_spend_est_monthly: 8000,
    ghl_detected: false,
    decision_maker: "Dr. Luis Ortega",
    decision_maker_title: "Medical Director",
    email: "lortega@northstar.example.com",
    mx_verified: true,
    latencies: [141, 255, 904, 156],
  },
];

const agencySeeds: Seed[] = [
  {
    id: "northline",
    account_name: "Northline Collective",
    website: "northline.co",
    city: "Chicago",
    state: "IL",
    location_count: 1,
    place_rating: 4.7,
    review_count: 64,
    primary_category: "Marketing agency",
    open_role: "Closer",
    role_age_days: 6,
    after_hours_voicemail: false,
    voice_widget: false,
    scheduler: "GoHighLevel Calendar",
    meta_pixel: false,
    meta_spend_est_monthly: 0,
    ghl_detected: true,
    decision_maker: "Jordan Hale",
    decision_maker_title: "Managing Partner",
    email: "jordan@northline.co",
    mx_verified: true,
    motion: "software offer",
    latencies: [109, 278, 733, 171],
  },
  {
    id: "relay",
    account_name: "Relay & Co",
    website: "relayandco.com",
    city: "Denver",
    state: "CO",
    location_count: 1,
    place_rating: 4.9,
    review_count: 41,
    primary_category: "Marketing agency",
    open_role: "none",
    role_age_days: 0,
    after_hours_voicemail: false,
    voice_widget: false,
    scheduler: "Calendly Free Tier",
    meta_pixel: true,
    meta_spend_est_monthly: 8000,
    ghl_detected: false,
    decision_maker: "Priya Raman",
    decision_maker_title: "Founder",
    email: "priya@relayandco.com",
    mx_verified: true,
    motion: "software offer",
    latencies: [124, 319, 658, 149],
  },
  {
    id: "stackhouse",
    account_name: "Stackhouse Digital",
    website: "stackhouse.digital",
    city: "Atlanta",
    state: "GA",
    location_count: 1,
    place_rating: 4.5,
    review_count: 112,
    primary_category: "Automation agency",
    open_role: "Inbound Closer",
    role_age_days: 15,
    after_hours_voicemail: false,
    voice_widget: false,
    scheduler: "GoHighLevel Calendar",
    meta_pixel: false,
    meta_spend_est_monthly: 0,
    ghl_detected: true,
    decision_maker: "Chris Dalton",
    decision_maker_title: "CEO",
    email: "chris@stackhouse.digital",
    mx_verified: true,
    motion: "software offer",
    latencies: [136, 242, 871, 162],
  },
];

const hvacSeeds: Seed[] = [
  {
    id: "summit-comfort",
    account_name: "Summit Comfort Partners",
    website: "summitcomfort.com",
    city: "Dallas",
    state: "TX",
    location_count: 11,
    place_rating: 4.4,
    review_count: 980,
    primary_category: "HVAC contractor",
    open_role: "CSR / Closer",
    role_age_days: 4,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "GoHighLevel Calendar",
    meta_pixel: true,
    meta_spend_est_monthly: 8000,
    ghl_detected: true,
    decision_maker: "Dana Brooks",
    decision_maker_title: "VP Revenue",
    email: "dana.brooks@summitcomfort.com",
    mx_verified: true,
    latencies: [152, 288, 945, 177],
  },
  {
    id: "hearthline",
    account_name: "Hearthline Home Services",
    website: "hearthline.com",
    city: "Charlotte",
    state: "NC",
    location_count: 6,
    place_rating: 4.3,
    review_count: 540,
    primary_category: "Home services",
    open_role: "Front Desk Closer",
    role_age_days: 18,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "Calendly Free Tier",
    meta_pixel: false,
    meta_spend_est_monthly: 0,
    ghl_detected: false,
    decision_maker: "Andre Walsh",
    decision_maker_title: "Operating Partner",
    email: "andre@hearthline.com",
    mx_verified: true,
    latencies: [127, 310, 702, 191],
  },
  {
    id: "ironclad",
    account_name: "Ironclad Mechanical",
    website: "ironcladmech.com",
    city: "Columbus",
    state: "OH",
    location_count: 4,
    place_rating: 4.6,
    review_count: 310,
    primary_category: "Mechanical contractor",
    open_role: "Inbound Closer",
    role_age_days: 11,
    after_hours_voicemail: true,
    voice_widget: false,
    scheduler: "GoHighLevel Calendar",
    meta_pixel: true,
    meta_spend_est_monthly: 8000,
    ghl_detected: true,
    decision_maker: "Nina Patel",
    decision_maker_title: "Director of Call Center",
    email: "nina.patel@ironcladmech.com",
    mx_verified: true,
    latencies: [144, 269, 828, 158],
  },
];

function threads(rows: ReplyThread[]): ReplyThread[] {
  return rows;
}

const clinicThreads = threads([
  {
    id: "a-competitor",
    prospectId: "apex-regenerative",
    channel: "email",
    ago: "14m ago",
    body: "How is this different from Smith.ai or Ruby receptionists?",
  },
  {
    id: "a-pricing",
    prospectId: "solstice-peptide",
    channel: "linkedin",
    ago: "41m ago",
    body: "Send me pricing and a quick video.",
  },
  {
    id: "a-objection",
    prospectId: "northstar-wellness",
    channel: "sms",
    ago: "1h ago",
    body: "We tried a voice bot last year and patients hated it.",
  },
  {
    id: "a-meeting",
    prospectId: "apex-regenerative",
    channel: "email",
    ago: "2h ago",
    body: "Thursday at 2:30 PM EST works, here's my cell.",
  },
  {
    id: "a-nurture",
    prospectId: "solstice-peptide",
    channel: "linkedin",
    ago: "5h ago",
    body: "Not interested right now, follow up in Q1.",
  },
]);

const agencyThreads = threads([
  {
    id: "b-competitor",
    prospectId: "northline",
    channel: "email",
    ago: "9m ago",
    body: "How is this different from Instantly or Smartlead?",
  },
  {
    id: "b-pricing",
    prospectId: "relay",
    channel: "linkedin",
    ago: "33m ago",
    body: "Send me pricing and a quick video.",
  },
  {
    id: "b-objection",
    prospectId: "stackhouse",
    channel: "sms",
    ago: "1h ago",
    body: "We tried an outbound bot last year and clients hated it.",
  },
  {
    id: "b-meeting",
    prospectId: "northline",
    channel: "email",
    ago: "3h ago",
    body: "Thursday at 2:30 PM EST works, here's my cell.",
  },
  {
    id: "b-nurture",
    prospectId: "relay",
    channel: "linkedin",
    ago: "6h ago",
    body: "Not interested right now, follow up in Q1.",
  },
]);

const hvacThreads = threads([
  {
    id: "c-competitor",
    prospectId: "summit-comfort",
    channel: "email",
    ago: "18m ago",
    body: "How is this different from Smith.ai or Ruby receptionists?",
  },
  {
    id: "c-pricing",
    prospectId: "hearthline",
    channel: "linkedin",
    ago: "52m ago",
    body: "Send me pricing and a quick video.",
  },
  {
    id: "c-objection",
    prospectId: "ironclad",
    channel: "sms",
    ago: "2h ago",
    body: "We tried a voice bot last year and customers hated it.",
  },
  {
    id: "c-meeting",
    prospectId: "summit-comfort",
    channel: "email",
    ago: "4h ago",
    body: "Thursday at 2:30 PM EST works, here's my cell.",
  },
  {
    id: "c-nurture",
    prospectId: "hearthline",
    channel: "linkedin",
    ago: "8h ago",
    body: "Not interested right now, follow up in Q1.",
  },
]);

const sealedA: SealedBooking = {
  label: "Northshore Peptide · Dr. Elena Vasquez",
  agent_claim: {
    lead_status: "MEETING_BOOKED",
    calendar_event_id: "cal_evt_a17c90e2",
    slot: "Tue · 20 Oct · 10:30 AM EST",
    invitee_email: "elena@northshorepeptide.com",
    prospect_id: "northshore-peptide",
  },
  raw_api_response: {
    provider: "cal.com",
    calendar_event_id: "cal_evt_a17c90e2",
    status: "confirmed",
    slot: "Tue · 20 Oct · 10:30 AM EST",
    start: "2026-10-20T15:30:00.000Z",
    invitee_email: "elena@northshorepeptide.com",
    invitee_name: "Dr. Elena Vasquez",
    html_link: "https://cal.com/signal/cal_evt_a17c90e2",
    source: "calendar_api",
  },
};

const sealedB: SealedBooking = {
  label: "Aster & Co · Sam Ortiz",
  agent_claim: {
    lead_status: "MEETING_BOOKED",
    calendar_event_id: "ghl_evt_b44e12aa",
    slot: "Wed · 21 Oct · 1:00 PM EST",
    invitee_email: "sam@aster.example.com",
    prospect_id: "aster-co",
  },
  raw_api_response: {
    provider: "gohighlevel",
    calendar_event_id: "ghl_evt_b44e12aa",
    status: "confirmed",
    slot: "Wed · 21 Oct · 1:00 PM EST",
    start: "2026-10-21T18:00:00.000Z",
    invitee_email: "sam@aster.example.com",
    invitee_name: "Sam Ortiz",
    html_link: "https://app.gohighlevel.com/calendar/event/ghl_evt_b44e12aa",
    source: "calendar_api",
  },
};

const sealedC: SealedBooking = {
  label: "Bluebird Air · Monica Hale",
  agent_claim: {
    lead_status: "MEETING_BOOKED",
    calendar_event_id: "ghl_evt_c90d77f1",
    slot: "Tue · 20 Oct · 10:30 AM EST",
    invitee_email: "monica@bluebirdair.com",
    prospect_id: "bluebird-air",
  },
  raw_api_response: {
    provider: "gohighlevel",
    calendar_event_id: "ghl_evt_c90d77f1",
    status: "confirmed",
    slot: "Tue · 20 Oct · 10:30 AM EST",
    start: "2026-10-20T15:30:00.000Z",
    invitee_email: "monica@bluebirdair.com",
    invitee_name: "Monica Hale",
    html_link: "https://app.gohighlevel.com/calendar/event/ghl_evt_c90d77f1",
    source: "calendar_api",
  },
};

export const CAMPAIGNS: Campaign[] = [
  {
    id: "a",
    code: "A",
    name: "Peptide & Regenerative Medicine Clinics (US Multi-Location)",
    vertical: "clinic",
    verticalLabel: "Clinics",
    offer: "After-hours answering that books into the calendar the clinic already uses.",
    icp: [
      "US peptide, TRT, or regenerative clinics",
      "Hiring front desk, or running more than one site",
      "No voice widget and a weak after-hours path",
    ],
    channels: ["Email", "LinkedIn", "SMS"],
    calendarProvider: "cal.com",
    economics: { emailsSent: 1840, delivered: 1792, positiveReplies: 126, bookedCalls: 44, spend: 1812.8 },
    prospects: clinicSeeds.map((seed) => materialize("a", "clinic", seed)),
    threads: clinicThreads,
    sealed: sealedA,
  },
  {
    id: "b",
    code: "B",
    name: "B2B Marketing & Automation Agencies Adding Software Offers",
    vertical: "agency",
    verticalLabel: "Agencies",
    offer: "Claim-locked outbound for agencies turning a service into a software offer.",
    icp: [
      "B2B agencies on GoHighLevel or a free calendar tier",
      "Adding a software retainer this quarter",
      "Founder still writing the first-touch outbound",
    ],
    channels: ["Email", "LinkedIn", "SMS"],
    calendarProvider: "gohighlevel",
    economics: { emailsSent: 960, delivered: 941, positiveReplies: 71, bookedCalls: 22, spend: 1104 },
    prospects: agencySeeds.map((seed) => materialize("b", "agency", seed)),
    threads: agencyThreads,
    sealed: sealedB,
  },
  {
    id: "c",
    code: "C",
    name: "Private-Equity Backed HVAC & Home Services Rollups",
    vertical: "hvac",
    verticalLabel: "Rollups",
    offer: "Speed-to-lead for multi-branch rollups that still dump after-hours to voicemail.",
    icp: [
      "PE-backed HVAC and home-services platforms",
      "Four or more branches",
      "Paid demand and a missed-call problem",
    ],
    channels: ["Email", "LinkedIn", "SMS"],
    calendarProvider: "gohighlevel",
    economics: { emailsSent: 640, delivered: 618, positiveReplies: 39, bookedCalls: 15, spend: 980 },
    prospects: hvacSeeds.map((seed) => materialize("c", "hvac", seed)),
    threads: hvacThreads,
    sealed: sealedC,
  },
];

export function getCampaign(id: string): Campaign | undefined {
  return CAMPAIGNS.find((campaign) => campaign.id === id);
}

export function findProspect(id: string): { campaign: Campaign; prospect: Prospect } | undefined {
  for (const campaign of CAMPAIGNS) {
    const prospect = campaign.prospects.find((item) => item.id === id);
    if (prospect) return { campaign, prospect };
  }
  return undefined;
}

export function findThread(id: string): { campaign: Campaign; prospect: Prospect; thread: ReplyThread } | undefined {
  for (const campaign of CAMPAIGNS) {
    const thread = campaign.threads.find((item) => item.id === id);
    if (!thread) continue;
    const prospect = campaign.prospects.find((item) => item.id === thread.prospectId);
    if (prospect) return { campaign, prospect, thread };
  }
  return undefined;
}
