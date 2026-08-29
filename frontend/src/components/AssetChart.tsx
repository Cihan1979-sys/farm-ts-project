import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AssetDetail } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";

export default function AssetChart({ asset }: { asset: AssetDetail }) {
  const { lang, t } = useI18n();
  const up = asset.history.length > 1 && asset.history[asset.history.length - 1].close >= asset.history[0].close;
  const stroke = up ? "#10b981" : "#ef4444";

  return (
    <div
      data-testid="asset-chart"
      className="rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight">{t("chart_title")}</h2>
        <span className="font-mono text-xs text-muted-foreground">{asset.symbol}</span>
      </div>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={asset.history} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11 }}
              stroke="currentColor"
              className="text-muted-foreground"
              minTickGap={48}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 11 }}
              stroke="currentColor"
              className="text-muted-foreground"
              width={64}
              tickFormatter={(v: number) => v.toFixed(v < 5 ? 3 : 0)}
            />
            <Tooltip
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value) => formatPrice(Number(value), asset.currency, lang)}
            />
            {asset.sma50 !== null ? (
              <ReferenceLine y={asset.sma50} stroke="#38bdf8" strokeDasharray="4 4" />
            ) : null}
            {asset.sma200 !== null ? (
              <ReferenceLine y={asset.sma200} stroke="#a78bfa" strokeDasharray="6 3" />
            ) : null}
            <Area
              type="monotone"
              dataKey="close"
              stroke={stroke}
              strokeWidth={2}
              fill="url(#priceFill)"
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-sky-400" /> {t("m_sma50")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-violet-400" /> {t("m_sma200")}
        </span>
      </div>
    </div>
  );
}
