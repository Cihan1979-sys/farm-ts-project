import { useNavigate } from "react-router-dom";
import { ChevronRight, Star } from "lucide-react";
import SignalBadge from "@/components/SignalBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { changeClass, formatNumber, formatPercent, formatPrice } from "@/lib/format";
import { useToggleWatchlist } from "@/lib/useWatchlist";
import type { AssetSummary, AssetType } from "@/lib/types";

const TYPE_STYLE: Record<AssetType, string> = {
  stock: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  etf: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  crypto: "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

function scoreClass(score: number) {
  if (score >= 62) return "text-emerald-500 border-emerald-500/40 bg-emerald-500/10";
  if (score <= 40) return "text-rose-500 border-rose-500/40 bg-rose-500/10";
  return "text-amber-500 border-amber-500/40 bg-amber-500/10";
}

export default function AssetTable({ assets }: { assets: AssetSummary[] }) {
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const toggle = useToggleWatchlist();

  return (
    <div data-testid="asset-table" className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="border-border">
            <TableHead className="w-8" />
            <TableHead className="text-[11px] uppercase tracking-wider">{t("col_asset")}</TableHead>
            <TableHead className="text-right text-[11px] uppercase tracking-wider">
              {t("col_price")}
            </TableHead>
            <TableHead className="text-right text-[11px] uppercase tracking-wider">
              {t("col_change")}
            </TableHead>
            <TableHead className="hidden text-right text-[11px] uppercase tracking-wider md:table-cell">
              {t("col_rsi")}
            </TableHead>
            <TableHead className="hidden text-right text-[11px] uppercase tracking-wider lg:table-cell">
              {t("col_momentum")}
            </TableHead>
            <TableHead className="text-right text-[11px] uppercase tracking-wider">
              {t("col_score")}
            </TableHead>
            <TableHead className="text-right text-[11px] uppercase tracking-wider">
              {t("col_signal")}
            </TableHead>
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {assets.map((a) => (
            <TableRow
              key={a.symbol}
              data-testid={`asset-row-${a.symbol}`}
              onClick={() => navigate(`/asset/${encodeURIComponent(a.symbol)}`)}
              className="cursor-pointer border-border transition-colors duration-150 hover:bg-muted/60"
            >
              <TableCell>
                <button
                  type="button"
                  aria-label={a.in_watchlist ? t("remove_watchlist") : t("add_watchlist")}
                  data-testid={`watchlist-toggle-${a.symbol}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle.mutate({ symbol: a.symbol, active: a.in_watchlist });
                  }}
                  className="rounded p-1 text-muted-foreground transition-transform duration-150 hover:scale-110 hover:text-amber-400"
                >
                  <Star
                    className={cn("size-4", a.in_watchlist && "fill-amber-400 text-amber-400")}
                  />
                </button>
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-sm font-semibold">{a.symbol}</span>
                  <span className="flex items-center gap-2">
                    <span className="max-w-[9rem] truncate text-xs text-muted-foreground sm:max-w-none">
                      {a.name}
                    </span>
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                        TYPE_STYLE[a.type],
                      )}
                    >
                      {t(`type_${a.type}`)}
                    </span>
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right font-mono text-sm" data-testid={`asset-price-${a.symbol}`}>
                {formatPrice(a.price, a.currency, lang)}
              </TableCell>
              <TableCell className={cn("text-right font-mono text-sm", changeClass(a.change_percent))}>
                {formatPercent(a.change_percent)}
              </TableCell>
              <TableCell className="hidden text-right font-mono text-sm text-muted-foreground md:table-cell">
                {formatNumber(a.rsi, 1)}
              </TableCell>
              <TableCell
                className={cn(
                  "hidden text-right font-mono text-sm lg:table-cell",
                  changeClass(a.momentum_30d),
                )}
              >
                {formatPercent(a.momentum_30d)}
              </TableCell>
              <TableCell className="text-right">
                <span
                  data-testid={`asset-score-${a.symbol}`}
                  className={cn(
                    "inline-flex rounded-md border px-2 py-0.5 font-mono text-xs font-bold",
                    scoreClass(a.score),
                  )}
                >
                  {a.score.toFixed(0)}
                </span>
              </TableCell>
              <TableCell className="text-right">
                <SignalBadge signal={a.signal} testId={`asset-signal-${a.symbol}`} />
              </TableCell>
              <TableCell>
                <ChevronRight className="size-4 text-muted-foreground" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
