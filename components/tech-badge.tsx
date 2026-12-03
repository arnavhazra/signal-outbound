import { cx } from "@/lib/cx";

export function TechBadge({ label }: { label: string }) {
  const tone = label.startsWith("No Voice")
    ? "border-amber/40 bg-amber/10 text-amber"
    : label.startsWith("Uses Go")
      ? "border-mint/40 bg-mint/10 text-mint"
      : label.startsWith("Calendly")
        ? "border-lime/40 bg-lime/10 text-lime"
        : label.startsWith("Meta")
          ? "border-coral/40 bg-coral/10 text-coral"
          : "border-paper/20 bg-paper/5 text-paper";

  return (
    <span className={cx("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4", tone)}>
      {label}
    </span>
  );
}
