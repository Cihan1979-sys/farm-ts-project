import { ArrowDownRight, ArrowUpRight, Gauge, Minus, Trophy } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { MarketSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CardProps {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
  accent: string;
  testId: string;
}

function Kpi({ label, value, hint, icon, accent, testId }: CardProps) {
  return (
    <div
      data-testid={testId}
      className="group rounded-xl border border-border bg-card p-4 transition-transform duration-150 hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className={cn("rounded-md p-1.5", accent)}>{icon}</span>
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function MarketSummaryCards({ summary }: { summary?: MarketSummary }) {
  const { t } = useI18n();
  const sentimentKey = summary ? `sentiment_${summary.sentiment}` : "sentiment_neutral";

  return (
    <div
      data-testid="market-summary-cards"
      className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      <Kpi
        testId="kpi-buy"
        label={t("kpi_buy")}
        value={summary ? String(summary.buy_count) : "–"}
        hint={t("filter_all")}
        accent="bg-emerald-500/15 text-emerald-500"
        icon={<ArrowUpRight className="size-4" />}
      />
      <Kpi
        testId="kpi-hold"
        label={t("kpi_hold")}
        value={summary ? String(summary.hold_count) : "–"}
        accent="bg-amber-500/15 text-amber-500"
        icon={<Minus className="size-4" />}
      />
      <Kpi
        testId="kpi-sell"
        label={t("kpi_sell")}
        value={summary ? String(summary.sell_count) : "–"}
        accent="bg-rose-500/15 text-rose-500"
        icon={<ArrowDownRight className="size-4" />}
      />
      <Kpi
        testId="kpi-sentiment"
        label={t("kpi_sentiment")}
        value={t(sentimentKey)}
        hint={
          summary
            ? `${t("avg_score")} ${summary.avg_score.toFixed(0)} · ${t("top_pick")}: ${summary.top_buy_symbol ?? "–"}`
            : undefined
        }
        accent="bg-sky-500/15 text-sky-500"
        icon={summary && summary.top_buy_symbol ? <Trophy className="size-4" /> : <Gauge className="size-4" />}
      />
    </div>
  );
}
