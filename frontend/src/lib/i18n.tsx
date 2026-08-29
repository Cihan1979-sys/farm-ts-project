import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Lang = "de" | "en";

type Dict = Record<string, { de: string; en: string }>;

export const STRINGS: Dict = {
  app_title: { de: "Signal Terminal", en: "Signal Terminal" },
  app_tagline: {
    de: "Aktien, ETFs & Kryptos mit Kauf-, Halte- und Verkaufssignalen",
    en: "Stocks, ETFs & crypto with buy, hold and sell signals",
  },
  live_data: { de: "Live-Kurse", en: "Live prices" },
  nav_dashboard: { de: "Dashboard", en: "Dashboard" },
  search_placeholder: { de: "Symbol oder Name suchen…", en: "Search symbol or name…" },
  filter_all: { de: "Alle", en: "All" },
  filter_stock: { de: "Aktien", en: "Stocks" },
  filter_etf: { de: "ETFs", en: "ETFs" },
  filter_crypto: { de: "Kryptos", en: "Crypto" },
  filter_watchlist: { de: "Watchlist", en: "Watchlist" },
  col_asset: { de: "Wert", en: "Asset" },
  col_price: { de: "Kurs", en: "Price" },
  col_change: { de: "Heute", en: "Today" },
  col_score: { de: "Score", en: "Score" },
  col_rsi: { de: "RSI", en: "RSI" },
  col_momentum: { de: "Momentum 30T", en: "Momentum 30d" },
  col_signal: { de: "Signal", en: "Signal" },
  col_actions: { de: "", en: "" },
  signal_buy: { de: "KAUFEN", en: "BUY" },
  signal_hold: { de: "HALTEN", en: "HOLD" },
  signal_sell: { de: "VERKAUFEN", en: "SELL" },
  kpi_buy: { de: "Kaufsignale", en: "Buy signals" },
  kpi_hold: { de: "Haltesignale", en: "Hold signals" },
  kpi_sell: { de: "Verkaufssignale", en: "Sell signals" },
  kpi_sentiment: { de: "Marktstimmung", en: "Market sentiment" },
  sentiment_bullish: { de: "Bullisch", en: "Bullish" },
  sentiment_neutral: { de: "Neutral", en: "Neutral" },
  sentiment_bearish: { de: "Bärisch", en: "Bearish" },
  top_pick: { de: "Stärkster Wert", en: "Strongest asset" },
  avg_score: { de: "Ø Score", en: "Avg score" },
  watchlist_title: { de: "Meine Watchlist", en: "My watchlist" },
  watchlist_empty: {
    de: "Noch keine Werte beobachtet. Tippe auf den Stern in der Tabelle.",
    en: "Nothing tracked yet. Tap the star in the table.",
  },
  loading: { de: "Daten werden geladen…", en: "Loading data…" },
  error_data: {
    de: "Kursdaten sind aktuell nicht erreichbar. Bitte später erneut versuchen.",
    en: "Market data is unavailable right now. Please try again later.",
  },
  no_results: { de: "Keine Treffer für diesen Filter.", en: "No matches for this filter." },
  back: { de: "Zurück zum Dashboard", en: "Back to dashboard" },
  chart_title: { de: "Kursverlauf (180 Tage)", en: "Price history (180 days)" },
  metrics_title: { de: "Technische Kennzahlen", en: "Technical metrics" },
  ai_title: { de: "KI-Analyse", en: "AI analysis" },
  ai_generate: { de: "KI-Analyse generieren", en: "Generate AI analysis" },
  ai_regenerate: { de: "Neu generieren", en: "Regenerate" },
  ai_loading: { de: "Claude analysiert den Wert…", en: "Claude is analysing this asset…" },
  ai_hint: {
    de: "Erhalte eine Begründung in Klartext, warum dieses Signal gilt.",
    en: "Get a plain-language explanation of why this signal applies.",
  },
  ai_bullish: { de: "Dafür spricht", en: "Bullish factors" },
  ai_bearish: { de: "Dagegen spricht", en: "Bearish factors" },
  ai_confidence: { de: "Konfidenz", en: "Confidence" },
  ai_error: { de: "KI-Analyse fehlgeschlagen.", en: "AI analysis failed." },
  score_reasons: { de: "Signal-Begründung", en: "Signal drivers" },
  add_watchlist: { de: "Zur Watchlist", en: "Add to watchlist" },
  remove_watchlist: { de: "Aus Watchlist entfernen", en: "Remove from watchlist" },
  type_stock: { de: "Aktie", en: "Stock" },
  type_etf: { de: "ETF", en: "ETF" },
  type_crypto: { de: "Krypto", en: "Crypto" },
  m_rsi: { de: "RSI (14)", en: "RSI (14)" },
  m_sma50: { de: "SMA 50", en: "SMA 50" },
  m_sma200: { de: "SMA 200", en: "SMA 200" },
  m_mom30: { de: "Momentum 30 Tage", en: "Momentum 30 days" },
  m_mom90: { de: "Momentum 90 Tage", en: "Momentum 90 days" },
  m_vola: { de: "Volatilität p.a.", en: "Volatility p.a." },
  disclaimer: {
    de: "Keine Anlageberatung. Signale basieren auf technischen Kennzahlen und dienen der Information.",
    en: "Not investment advice. Signals are based on technical metrics and are informational only.",
  },
  theme_toggle: { de: "Design wechseln", en: "Toggle theme" },
  reason_above_sma50: { de: "Kurs über dem 50-Tage-Durchschnitt", en: "Price above the 50-day average" },
  reason_below_sma50: { de: "Kurs unter dem 50-Tage-Durchschnitt", en: "Price below the 50-day average" },
  reason_above_sma200: { de: "Kurs über dem 200-Tage-Durchschnitt", en: "Price above the 200-day average" },
  reason_below_sma200: { de: "Kurs unter dem 200-Tage-Durchschnitt", en: "Price below the 200-day average" },
  reason_golden_cross: { de: "Golden Cross (SMA50 über SMA200)", en: "Golden cross (SMA50 above SMA200)" },
  reason_death_cross: { de: "Death Cross (SMA50 unter SMA200)", en: "Death cross (SMA50 below SMA200)" },
  reason_rsi_oversold: { de: "RSI überverkauft (< 30)", en: "RSI oversold (< 30)" },
  reason_rsi_overbought: { de: "RSI überkauft (> 70)", en: "RSI overbought (> 70)" },
  reason_rsi_neutral: { de: "RSI im neutralen Bereich", en: "RSI in neutral range" },
  reason_momentum_30d: { de: "Momentum der letzten 30 Tage", en: "Momentum over the last 30 days" },
  reason_high_volatility: { de: "Hohe Volatilität", en: "High volatility" },
};

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nValue>({
  lang: "de",
  setLang: () => {},
  t: (key: string) => key,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = localStorage.getItem("lang");
    return stored === "en" ? "en" : "de";
  });

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("lang", l);
    setLangState(l);
  }, []);

  const t = useCallback(
    (key: string) => {
      const entry = STRINGS[key];
      return entry ? entry[lang] : key;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
