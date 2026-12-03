import type { ClaimPart, DiffRow, Evidence, EvidenceValue, Prospect, VerifyResult } from "./types";

const ENTITY_STOP = new Set([
  "congrats",
  "congratulations",
  "hey",
  "hi",
  "hello",
  "thanks",
  "thank",
  "dear",
  "best",
  "hope",
  "just",
  "quick",
  "following",
  "the",
  "and",
  "your",
  "you",
  "our",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "please",
  "send",
  "not",
  "interested",
  "follow",
  "how",
  "what",
  "when",
  "where",
  "would",
  "could",
  "should",
  "this",
  "that",
  "with",
  "from",
]);

const BOOLEAN_PHRASES: Record<string, { onTrue: string[]; onFalse: string[] }> = {
  voice_widget: { onTrue: ["voice widget"], onFalse: ["no voice widget"] },
  after_hours_voicemail: { onTrue: ["voicemail"], onFalse: ["no after-hours voicemail"] },
  ghl_detected: { onTrue: ["gohighlevel"], onFalse: ["no gohighlevel"] },
  meta_pixel: { onTrue: ["meta pixel"], onFalse: ["no meta pixel"] },
  mx_verified: { onTrue: ["mx pass", "mx verified"], onFalse: ["mx fail"] },
};

function numberSurfaces(value: number): string[] {
  const surfaces = new Set<string>([String(value), value.toLocaleString("en-US")]);
  if (value >= 1000 && value % 1000 === 0) surfaces.add(`${value / 1000}k`);
  return [...surfaces];
}

function booleanSurfaceOk(key: string, value: boolean, text: string): boolean {
  const table = BOOLEAN_PHRASES[key];
  if (!table) return false;
  const normalized = text.toLowerCase();
  if (!value) return table.onFalse.some((phrase) => normalized.includes(phrase));
  if (table.onFalse.some((phrase) => normalized.includes(phrase))) return false;
  return table.onTrue.some((phrase) => normalized.includes(phrase));
}

function numberSurfaceOk(text: string, value: number): boolean {
  const normalized = text.toLowerCase().replace(/,/g, "");
  return numberSurfaces(value).some((surface) => normalized.includes(surface.toLowerCase().replace(/,/g, "")));
}

function stringSurfaceOk(text: string, value: string): boolean {
  const left = text.toLowerCase().trim();
  const right = value.toLowerCase().trim();
  return right.includes(left) || left.includes(right);
}

function checkBound(evidence: Evidence, step: string, part: Extract<ClaimPart, { type: "claim" }>): DiffRow {
  const actual = evidence[part.key];
  const base = {
    step,
    claim: part.text,
    key: part.key,
    evidenceValue: actual === undefined ? null : String(actual),
  };

  if (actual === undefined) {
    return { ...base, verdict: "MISMATCH", reasons: [`Evidence has no key "${part.key}".`] };
  }

  if (typeof part.value === "boolean" || typeof actual === "boolean") {
    if (actual !== part.value) {
      return {
        ...base,
        verdict: "MISMATCH",
        reasons: [`Evidence ${part.key} is ${String(actual)}; the claim says ${String(part.value)}.`],
      };
    }
    if (!booleanSurfaceOk(part.key, part.value === true, part.text)) {
      return {
        ...base,
        verdict: "MISMATCH",
        reasons: [`"${part.text}" is not a valid surface for ${part.key}=${String(part.value)}.`],
      };
    }
    return { ...base, verdict: "GROUNDED", reasons: [`${part.key} matches the researcher payload.`] };
  }

  if (typeof part.value === "number" || typeof actual === "number") {
    if (Number(actual) !== Number(part.value)) {
      return {
        ...base,
        verdict: "MISMATCH",
        reasons: [`Evidence ${part.key} is ${String(actual)}; the claim says ${String(part.value)}.`],
      };
    }
    if (!numberSurfaceOk(part.text, Number(part.value))) {
      return {
        ...base,
        verdict: "MISMATCH",
        reasons: [`Span "${part.text}" does not contain ${String(part.value)}.`],
      };
    }
    return { ...base, verdict: "GROUNDED", reasons: [`${part.key}=${String(actual)} is cited in the line.`] };
  }

  if (String(actual) !== String(part.value)) {
    return {
      ...base,
      verdict: "MISMATCH",
      reasons: [`Evidence ${part.key} is "${String(actual)}"; the claim says "${String(part.value)}".`],
    };
  }
  if (!stringSurfaceOk(part.text, String(part.value))) {
    return {
      ...base,
      verdict: "MISMATCH",
      reasons: [`Span "${part.text}" is not supported by "${String(part.value)}".`],
    };
  }
  return { ...base, verdict: "GROUNDED", reasons: [`${part.key} matches the researcher payload.`] };
}

function evidenceNumbers(evidence: Evidence): Set<string> {
  const numbers = new Set<string>();
  for (const value of Object.values(evidence)) {
    if (typeof value === "number" && Number.isFinite(value)) numbers.add(String(value));
  }
  return numbers;
}

function extractNumbers(text: string): string[] {
  const found = new Set<string>();
  let scrubbed = text.replace(/\b(\d+)\s*k\b/gi, (_, digits: string) => {
    found.add(String(Number(digits) * 1000));
    return " ";
  });
  scrubbed = scrubbed.replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (_, digits: string) => {
    found.add(String(Number(digits)));
    return " ";
  });
  if (/\bfirst\s+(clinic|location|office|branch)/i.test(text)) found.add("1");
  if (/\bsecond\s+(clinic|location|office|branch)/i.test(text)) found.add("2");
  if (/\bthird\s+(clinic|location|office|branch)/i.test(text)) found.add("3");
  for (const match of scrubbed.matchAll(/\b\d+(?:\.\d+)?\b/g)) {
    found.add(String(Number(match[0])));
  }
  return [...found];
}

function extractEntities(text: string): string[] {
  const matches = text.match(/\b[A-Z][a-zA-Z'’]+\b/g) ?? [];
  const unique = new Set<string>();
  for (const match of matches) {
    if (!ENTITY_STOP.has(match.toLowerCase())) unique.add(match);
  }
  return [...unique];
}

function checkInjected(evidence: Evidence, claim: string): DiffRow {
  const reasons: string[] = [];
  const numbers = evidenceNumbers(evidence);
  for (const value of extractNumbers(claim)) {
    if (!numbers.has(value)) reasons.push(`Number ${value} is not a value in the evidence payload.`);
  }

  const blob = JSON.stringify(evidence).toLowerCase();
  for (const entity of extractEntities(claim)) {
    if (!blob.includes(entity.toLowerCase())) {
      const city = typeof evidence.city === "string" ? ` City on file is ${evidence.city}.` : "";
      reasons.push(`"${entity}" does not appear in the evidence payload.${city}`);
    }
  }

  const ordinal = claim.match(/\b(\d+)(?:st|nd|rd|th)\s+(clinic|location|office|branch)/i);
  if (ordinal && typeof evidence.location_count === "number" && evidence.location_count < Number(ordinal[1])) {
    reasons.push(`location_count is ${evidence.location_count}; this claim implies ${ordinal[1]} locations.`);
  }

  if (reasons.length === 0) {
    const factual = extractNumbers(claim).length > 0 || extractEntities(claim).length > 0;
    return {
      step: "Injected claim",
      claim,
      key: null,
      evidenceValue: null,
      verdict: "GROUNDED",
      reasons: [
        factual
          ? "Every numeral and named entity in the injected line appears in the evidence payload."
          : "No numeral or named entity to bind. Treated as a non-factual line.",
      ],
    };
  }

  return {
    step: "Injected claim",
    claim,
    key: null,
    evidenceValue: null,
    verdict: "UNGROUNDED",
    reasons,
  };
}

function isClaim(part: ClaimPart): part is Extract<ClaimPart, { type: "claim" }> {
  return part.type === "claim";
}

export function verifySequence(prospect: Prospect, injectedClaim?: string): VerifyResult {
  const rows: DiffRow[] = [];
  for (const step of prospect.sequence) {
    for (const part of step.subject ?? []) {
      if (isClaim(part)) rows.push(checkBound(prospect.evidence, `${step.label} · subject`, part));
    }
    for (const part of step.parts) {
      if (isClaim(part)) rows.push(checkBound(prospect.evidence, step.label, part));
    }
  }

  const injected = injectedClaim?.trim();
  if (injected) rows.push(checkInjected(prospect.evidence, injected));

  const blocked = rows.filter((row) => row.verdict !== "GROUNDED").length;
  const grounded = rows.length - blocked;
  const gate = blocked === 0 ? "PASS" : "BLOCKED";
  const injectedBlocked = rows.some((row) => row.step === "Injected claim" && row.verdict !== "GROUNDED");

  let summary = "Every cited claim matches the researcher payload. The outbound gate is open.";
  if (gate === "BLOCKED" && injectedBlocked) {
    summary = "The gate held this sequence. The injected line is not in the researcher payload.";
  } else if (gate === "BLOCKED") {
    summary = "The gate held this sequence. A bound claim does not match the researcher payload.";
  }

  return {
    gate,
    summary,
    prospectId: prospect.id,
    accountName: prospect.accountName,
    grounded,
    blocked,
    rows,
    checkedAt: new Date().toISOString(),
  };
}

export function evidencePreview(value: EvidenceValue): string {
  return String(value);
}
