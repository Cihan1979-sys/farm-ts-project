import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { Signal } from "@/lib/types";

const STYLES: Record<Signal, string> = {
  BUY: "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 shadow-[0_0_14px_-4px_rgba(16,185,129,0.55)]",
  HOLD: "bg-amber-500/15 text-amber-500 border-amber-500/40 shadow-[0_0_14px_-4px_rgba(245,158,11,0.5)]",
  SELL: "bg-rose-500/15 text-rose-500 border-rose-500/40 shadow-[0_0_14px_-4px_rgba(239,68,68,0.5)]",
};

const LABEL_KEY: Record<Signal, string> = {
  BUY: "signal_buy",
  HOLD: "signal_hold",
  SELL: "signal_sell",
};

export default function SignalBadge({
  signal,
  size = "sm",
  testId,
}: {
  signal: Signal;
  size?: "sm" | "lg";
  testId?: string;
}) {
  const { t } = useI18n();
  const Icon = signal === "BUY" ? ArrowUpRight : signal === "SELL" ? ArrowDownRight : Minus;
  return (
    <span
      data-testid={testId ?? `signal-badge-${signal.toLowerCase()}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border font-semibold uppercase tracking-wider transition-colors duration-150",
        size === "lg" ? "px-3 py-1.5 text-sm" : "px-2 py-0.5 text-[11px]",
        STYLES[signal],
      )}
    >
      <Icon className={size === "lg" ? "size-4" : "size-3"} strokeWidth={2.5} />
      {t(LABEL_KEY[signal])}
    </span>
  );
}
