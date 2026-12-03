import { formatInt, formatPct, formatUsd } from "./format";
import type { Economics, EconomicsView } from "./types";

export function computeEconomics(
  base: Economics,
  extras: { sent: number; positive: number; bookedDelta: number },
): EconomicsView {
  const sent = base.emailsSent + extras.sent;
  const delivered = base.delivered + extras.sent;
  const positive = base.positiveReplies + extras.positive;
  const booked = Math.max(0, base.bookedCalls + extras.bookedDelta);
  const cost = booked > 0 ? base.spend / booked : 0;

  return {
    sent,
    delivered,
    positive,
    booked,
    spend: base.spend,
    sentDelta: extras.sent,
    positiveDelta: extras.positive,
    bookedDelta: extras.bookedDelta,
    deliverability: formatPct(delivered, sent),
    positiveRate: formatPct(positive, delivered),
    costPerBooked: formatUsd(cost),
    deliverabilityRatio: `${formatInt(delivered)} / ${formatInt(sent)}`,
    positiveRatio: `${formatInt(positive)} / ${formatInt(delivered)}`,
    costRatio: `${formatUsd(base.spend)} / ${formatInt(booked)} booked`,
  };
}
