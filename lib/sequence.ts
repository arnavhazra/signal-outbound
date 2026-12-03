import type { ClaimPart, Evidence, EvidenceValue, SequenceStep, Vertical } from "./types";

function T(text: string): ClaimPart {
  return { type: "text", text };
}

function C(text: string, key: string, value: EvidenceValue): ClaimPart {
  return { type: "claim", text, key, value };
}

function firstName(full: string): string {
  return full.replace(/^Dr\.\s+/i, "").split(/\s+/)[0] ?? full;
}

function voiceClaim(evidence: Evidence): ClaimPart {
  if (evidence.voice_widget === true) return C("voice widget", "voice_widget", true);
  return C("no voice widget", "voice_widget", false);
}

function locationClause(evidence: Evidence): ClaimPart[] {
  if (Number(evidence.location_count) > 1) {
    const parts: ClaimPart[] = [
      T(" across "),
      C(String(evidence.location_count), "location_count", evidence.location_count),
      T(" locations in "),
      C(String(evidence.city), "city", evidence.city),
    ];
    if (typeof evidence.secondary_city === "string") {
      parts.push(T(" and "), C(evidence.secondary_city, "secondary_city", evidence.secondary_city));
    }
    return parts;
  }
  return [T(" in "), C(String(evidence.city), "city", evidence.city)];
}

function voicemailSentence(evidence: Evidence): ClaimPart[] {
  if (evidence.after_hours_voicemail === true) {
    return [T(" After-hours rolls to "), C("voicemail", "after_hours_voicemail", true), T(".")];
  }
  return [
    T(" The listing shows "),
    C("no after-hours voicemail", "after_hours_voicemail", false),
    T("."),
  ];
}

function closing(evidence: Evidence, vertical: Vertical): ClaimPart[] {
  if (vertical === "agency" && typeof evidence.motion === "string") {
    return [
      T(" We run the outbound loop for that "),
      C("software offer", "motion", evidence.motion),
      T(". Every prospect fact in this note resolves to a source field."),
    ];
  }
  if (vertical === "hvac") {
    return [
      T(
        evidence.after_hours_voicemail === true
          ? " We cover the after-hours calls and book them onto the calendar the locations already use."
          : " We route new inbound onto the calendar the locations already use.",
      ),
    ];
  }
  return [T(" We answer those calls and book them onto the scheduler you already run.")];
}

function subject(evidence: Evidence, vertical: Vertical): ClaimPart[] {
  const parts: ClaimPart[] = [
    C(String(evidence.account_name), "account_name", evidence.account_name),
    T(" · "),
    C(String(evidence.city), "city", evidence.city),
  ];
  if (vertical === "agency" && typeof evidence.motion === "string") {
    parts.push(T(" · "), C("software offer", "motion", evidence.motion));
  } else if (evidence.after_hours_voicemail === true) {
    parts.push(T(" · after-hours "), C("voicemail", "after_hours_voicemail", true));
  }
  return parts;
}

function emailParts(evidence: Evidence, vertical: Vertical): ClaimPart[] {
  const sitting = vertical === "agency" ? " is at a " : " is sitting at a ";
  const parts: ClaimPart[] = [
    C(firstName(String(evidence.decision_maker)), "decision_maker", evidence.decision_maker),
    T(" — "),
    C(String(evidence.account_name), "account_name", evidence.account_name),
    T(sitting),
    C(String(evidence.place_rating), "place_rating", evidence.place_rating),
    T(" from "),
    C(String(evidence.review_count), "review_count", evidence.review_count),
    T(" reviews"),
    ...locationClause(evidence),
    T(". The site shows "),
    voiceClaim(evidence),
    T("."),
  ];

  if (evidence.ghl_detected === true) {
    parts.push(T(" "), C("GoHighLevel", "ghl_detected", true), T(" is installed, and scheduling sits on "));
  } else {
    parts.push(T(" Scheduling sits on "));
  }
  parts.push(C(String(evidence.scheduler), "scheduler", evidence.scheduler), T("."));
  parts.push(...voicemailSentence(evidence));

  if (evidence.open_role !== "none") {
    const role = String(evidence.open_role);
    const article = /^[aeiou]/i.test(role) ? "an" : "a";
    parts.push(T(` You're hiring ${article} `), C(role, "open_role", evidence.open_role), T("."));
  }

  if (evidence.meta_pixel === true && Number(evidence.meta_spend_est_monthly) >= 8000) {
    parts.push(
      T(" "),
      C("Meta Pixel", "meta_pixel", true),
      T(" is active, estimated at "),
      C("8k", "meta_spend_est_monthly", evidence.meta_spend_est_monthly),
      T(" a month."),
    );
  }

  parts.push(...closing(evidence, vertical));
  return parts;
}

function linkedinParts(evidence: Evidence, vertical: Vertical): ClaimPart[] {
  const parts: ClaimPart[] = [
    C(firstName(String(evidence.decision_maker)), "decision_maker", evidence.decision_maker),
    T(", "),
    C(String(evidence.account_name), "account_name", evidence.account_name),
    T(": "),
    C(String(evidence.place_rating), "place_rating", evidence.place_rating),
    T(" from "),
    C(String(evidence.review_count), "review_count", evidence.review_count),
    T(" reviews"),
    ...locationClause(evidence),
    T(". The site shows "),
    voiceClaim(evidence),
    T(". "),
  ];

  if (evidence.after_hours_voicemail === true) {
    parts.push(T("After-hours hits "), C("voicemail", "after_hours_voicemail", true), T(". "));
  } else {
    parts.push(T("The listing shows "), C("no after-hours voicemail", "after_hours_voicemail", false), T(". "));
  }

  if (evidence.open_role !== "none") {
    parts.push(T("Hiring "), C(String(evidence.open_role), "open_role", evidence.open_role), T(". "));
  }

  if (vertical === "agency" && typeof evidence.motion === "string") {
    parts.push(T("Building outbound for the "), C("software offer", "motion", evidence.motion), T(". "));
  }

  parts.push(T("Open to a short look?"));
  return parts;
}

function smsParts(evidence: Evidence, vertical: Vertical): ClaimPart[] {
  const parts: ClaimPart[] = [
    C(firstName(String(evidence.decision_maker)), "decision_maker", evidence.decision_maker),
    T(" — "),
    C(String(evidence.account_name), "account_name", evidence.account_name),
    T(": "),
  ];

  if (evidence.after_hours_voicemail === true) {
    parts.push(C("voicemail", "after_hours_voicemail", true), T(" still takes after-hours. "));
  } else {
    parts.push(C("no after-hours voicemail", "after_hours_voicemail", false), T(". "));
  }

  if (evidence.open_role !== "none") {
    parts.push(T("Hiring "), C(String(evidence.open_role), "open_role", evidence.open_role), T(". "));
  } else if (vertical === "agency" && typeof evidence.motion === "string") {
    parts.push(T("On the "), C("software offer", "motion", evidence.motion), T(". "));
  }

  parts.push(T("Worth a short look?"));
  return parts;
}

export function renderParts(parts: ClaimPart[]): string {
  return parts.map((part) => part.text).join("");
}

export function claimCount(steps: SequenceStep[]): number {
  return steps.reduce((total, step) => {
    const subject = step.subject?.filter((part) => part.type === "claim").length ?? 0;
    const body = step.parts.filter((part) => part.type === "claim").length;
    return total + subject + body;
  }, 0);
}

export function buildSequence(evidence: Evidence, vertical: Vertical): SequenceStep[] {
  return [
    {
      channel: "email",
      label: "Email",
      subject: subject(evidence, vertical),
      parts: emailParts(evidence, vertical),
    },
    { channel: "linkedin", label: "LinkedIn", parts: linkedinParts(evidence, vertical) },
    { channel: "sms", label: "SMS", parts: smsParts(evidence, vertical) },
  ];
}

export function groundedIcebreaker(evidence: Evidence): string {
  return `${evidence.account_name} is at ${evidence.place_rating} from ${evidence.review_count} reviews in ${evidence.city}`;
}

export const TAMPA_CLAIM = "Congrats on your 3rd clinic in Tampa";
