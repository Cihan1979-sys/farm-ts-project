import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bot, Sparkles, Star, TriangleAlert } from "lucide-react";
import Header from "@/components/Header";
import AssetChart from "@/components/AssetChart";
import SignalBadge from "@/components/SignalBadge";
import { Button } from "@/components/ui/button";
import { apiGet, apiPost } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { changeClass, formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { useToggleWatchlist } from "@/lib/useWatchlist";
import type { AiAnalysis, AssetDetail } from "@/lib/types";

function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-1 font-mono text-base font-semibold", tone)}>{value}</p>
    </div>
  );
}

export default function AssetDetailPage() {
  const { symbol = "" } = useParams();
  const { lang, t } = useI18n();
  const toggle = useToggleWatchlist();

  const assetQuery = useQuery({
    queryKey: ["asset", symbol],
    queryFn: () => apiGet<AssetDetail>(`/assets/${encodeURIComponent(symbol)}`),
    retry: 1,
    enabled: symbol.length > 0,
  });

  const analysis = useMutation({
    mutationFn: (refresh: boolean) =>
      apiPost<AiAnalysis>(`/assets/${encodeURIComponent(symbol)}/analysis`, { lang, refresh }),
  });

  const asset = assetQuery.isError ? undefined : assetQuery.data;

  return (
    <div className="min-h-screen">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          data-testid="back-link"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("back")}
        </Link>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              data-testid="asset-detail-symbol"
              className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              {symbol}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground" data-testid="asset-detail-name">
              {asset ? `${asset.name} · ${t(`type_${asset.type}`)}` : "—"}
            </p>
          </div>
          {asset ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-2xl font-semibold" data-testid="asset-detail-price">
                {formatPrice(asset.price, asset.currency, lang)}
              </span>
              <span
                className={cn("font-mono text-sm", changeClass(asset.change_percent))}
                data-testid="asset-detail-change"
              >
                {formatPercent(asset.change_percent)}
              </span>
              <SignalBadge signal={asset.signal} size="lg" testId="asset-detail-signal" />
              <span
                data-testid="asset-detail-score"
                className="rounded-md border border-border px-2.5 py-1 font-mono text-sm font-bold"
              >
                {asset.score.toFixed(0)}/100
              </span>
              <Button
                variant={asset.in_watchlist ? "secondary" : "outline"}
                size="sm"
                data-testid="detail-watchlist-btn"
                onClick={() => toggle.mutate({ symbol: asset.symbol, active: asset.in_watchlist })}
              >
                <Star className={cn("size-4", asset.in_watchlist && "fill-amber-400 text-amber-400")} />
                {asset.in_watchlist ? t("remove_watchlist") : t("add_watchlist")}
              </Button>
            </div>
          ) : null}
        </div>

        {assetQuery.isError ? (
          <div
            data-testid="asset-detail-error"
            className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-500"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{t("error_data")}</span>
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {asset ? (
              <AssetChart asset={asset} />
            ) : (
              <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                {assetQuery.isError ? t("error_data") : t("loading")}
              </div>
            )}

            <div
              data-testid="ai-analysis-card"
              className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-heading text-lg font-semibold tracking-tight">
                  <Bot className="size-5 text-sky-400" />
                  {t("ai_title")}
                </h2>
                <Button
                  size="sm"
                  data-testid="ai-analyze-btn"
                  disabled={!asset || analysis.isPending}
                  onClick={() => analysis.mutate(analysis.data !== undefined)}
                >
                  <Sparkles className="size-4" />
                  {analysis.data ? t("ai_regenerate") : t("ai_generate")}
                </Button>
              </div>

              {analysis.isPending ? (
                <p data-testid="ai-loading" className="mt-4 text-sm text-muted-foreground">
                  {t("ai_loading")}
                </p>
              ) : analysis.isError ? (
                <p data-testid="ai-error" className="mt-4 text-sm text-rose-500">
                  {t("ai_error")}
                </p>
              ) : analysis.data ? (
                <div className="mt-4 space-y-4" data-testid="ai-analysis-result">
                  <p className="text-sm leading-relaxed">{analysis.data.summary}</p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">
                        {t("ai_bullish")}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                        {analysis.data.bullish.map((b) => (
                          <li key={b} className="flex gap-2">
                            <span className="text-emerald-500">+</span>
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-500">
                        {t("ai_bearish")}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                        {analysis.data.bearish.map((b) => (
                          <li key={b} className="flex gap-2">
                            <span className="text-rose-500">−</span>
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("ai_confidence")}: {analysis.data.confidence}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">{t("ai_hint")}</p>
              )}
            </div>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div
              data-testid="technical-metrics"
              className="rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <h2 className="font-heading text-base font-semibold tracking-tight">
                {t("metrics_title")}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Metric label={t("m_rsi")} value={formatNumber(asset?.rsi ?? null, 1)} />
                <Metric
                  label={t("m_vola")}
                  value={asset?.volatility != null ? `${asset.volatility.toFixed(1)} %` : "–"}
                />
                <Metric
                  label={t("m_sma50")}
                  value={
                    asset?.sma50 != null ? formatPrice(asset.sma50, asset.currency, lang) : "–"
                  }
                />
                <Metric
                  label={t("m_sma200")}
                  value={
                    asset?.sma200 != null ? formatPrice(asset.sma200, asset.currency, lang) : "–"
                  }
                />
                <Metric
                  label={t("m_mom30")}
                  value={formatPercent(asset?.momentum_30d ?? null)}
                  tone={changeClass(asset?.momentum_30d ?? null)}
                />
                <Metric
                  label={t("m_mom90")}
                  value={formatPercent(asset?.momentum_90d ?? null)}
                  tone={changeClass(asset?.momentum_90d ?? null)}
                />
              </div>
            </div>

            <div
              data-testid="signal-reasons"
              className="rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <h2 className="font-heading text-base font-semibold tracking-tight">
                {t("score_reasons")}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {(asset?.reasons ?? []).map((r) => (
                  <li key={r.key} className="flex items-start gap-2">
                    <span
                      className={cn(
                        "mt-1.5 size-1.5 shrink-0 rounded-full",
                        r.impact === "positive"
                          ? "bg-emerald-500"
                          : r.impact === "negative"
                            ? "bg-rose-500"
                            : "bg-amber-500",
                      )}
                    />
                    <span className="text-muted-foreground">{t(`reason_${r.key}`)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t("disclaimer")}</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
