import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search, Star, TriangleAlert } from "lucide-react";
import Header from "@/components/Header";
import AssetTable from "@/components/AssetTable";
import MarketSummaryCards from "@/components/MarketSummaryCards";
import SignalBadge from "@/components/SignalBadge";
import { Input } from "@/components/ui/input";
import { apiGet } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { changeClass, formatPercent } from "@/lib/format";
import type { AssetSummary, MarketSummary } from "@/lib/types";

const FILTERS = [
  { key: "all", label: "filter_all" },
  { key: "stock", label: "filter_stock" },
  { key: "etf", label: "filter_etf" },
  { key: "crypto", label: "filter_crypto" },
  { key: "watchlist", label: "filter_watchlist" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default function Home() {
  const { t } = useI18n();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");

  const assetsQuery = useQuery({
    queryKey: ["assets"],
    queryFn: () => apiGet<AssetSummary[]>("/assets"),
    retry: 1,
    staleTime: 60_000,
  });

  const summaryQuery = useQuery({
    queryKey: ["market-summary"],
    queryFn: () => apiGet<MarketSummary>("/market/summary"),
    retry: 1,
    staleTime: 60_000,
  });

  const all = assetsQuery.data ?? [];
  const failed = assetsQuery.isError;

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return all.filter((a) => {
      if (filter === "watchlist" && !a.in_watchlist) return false;
      if (filter !== "all" && filter !== "watchlist" && a.type !== filter) return false;
      if (needle && !a.symbol.toLowerCase().includes(needle) && !a.name.toLowerCase().includes(needle))
        return false;
      return true;
    });
  }, [all, filter, search]);

  const watched = all.filter((a) => a.in_watchlist);

  const counts: Record<FilterKey, number> = {
    all: all.length,
    stock: all.filter((a) => a.type === "stock").length,
    etf: all.filter((a) => a.type === "etf").length,
    crypto: all.filter((a) => a.type === "crypto").length,
    watchlist: watched.length,
  };

  return (
    <div className="min-h-screen">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <h1
            data-testid="dashboard-title"
            className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            {t("app_title")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("app_tagline")}
          </p>
        </div>

        <MarketSummaryCards summary={summaryQuery.isError ? undefined : summaryQuery.data} />

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div data-testid="filter-tabs" className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    data-testid={`filter-type-${f.key}`}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                      filter === f.key
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t(f.label)}
                    <span className="ml-1.5 font-mono text-[10px] opacity-70">{counts[f.key]}</span>
                  </button>
                ))}
              </div>
              <div className="relative sm:ml-auto sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  data-testid="asset-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("search_placeholder")}
                  className="pl-9"
                />
              </div>
            </div>

            {failed ? (
              <div
                data-testid="assets-error"
                className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-500"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>{t("error_data")}</span>
              </div>
            ) : assetsQuery.isLoading ? (
              <div
                data-testid="assets-loading"
                className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground"
              >
                {t("loading")}
              </div>
            ) : visible.length === 0 ? (
              <div
                data-testid="assets-empty"
                className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground"
              >
                {t("no_results")}
              </div>
            ) : (
              <AssetTable assets={visible} />
            )}

            <p className="text-xs leading-relaxed text-muted-foreground">{t("disclaimer")}</p>
          </div>

          <aside className="lg:col-span-4">
            <div
              data-testid="watchlist-panel"
              className="rounded-xl border border-border bg-card p-4"
            >
              <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
                <Star className="size-4 text-amber-400" />
                {t("watchlist_title")}
              </h2>
              {watched.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {t("watchlist_empty")}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {watched.map((a) => (
                    <li key={a.symbol}>
                      <Link
                        to={`/asset/${encodeURIComponent(a.symbol)}`}
                        data-testid={`watchlist-item-${a.symbol}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 transition-colors duration-150 hover:bg-muted/60"
                      >
                        <span className="flex flex-col">
                          <span className="font-mono text-sm font-semibold">{a.symbol}</span>
                          <span className={cn("font-mono text-[11px]", changeClass(a.change_percent))}>
                            {formatPercent(a.change_percent)}
                          </span>
                        </span>
                        <SignalBadge signal={a.signal} testId={`watchlist-signal-${a.symbol}`} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
