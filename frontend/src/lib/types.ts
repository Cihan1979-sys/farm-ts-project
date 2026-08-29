// Hand-written mirrors of the Pydantic models in backend/models/assets.py — keep in sync.
export type AssetType = "stock" | "etf" | "crypto";
export type Signal = "BUY" | "HOLD" | "SELL";

export interface ScoreReason {
  key: string;
  impact: "positive" | "negative" | "neutral";
}

export interface AssetSummary {
  symbol: string;
  name: string;
  type: AssetType;
  currency: string;
  price: number;
  change_percent: number;
  score: number;
  signal: Signal;
  rsi: number | null;
  momentum_30d: number | null;
  in_watchlist: boolean;
}

export interface PricePoint {
  date: string;
  close: number;
}

export interface AssetDetail {
  symbol: string;
  name: string;
  type: AssetType;
  currency: string;
  price: number;
  change_percent: number;
  score: number;
  signal: Signal;
  rsi: number | null;
  sma50: number | null;
  sma200: number | null;
  momentum_30d: number | null;
  momentum_90d: number | null;
  volatility: number | null;
  reasons: ScoreReason[];
  history: PricePoint[];
  in_watchlist: boolean;
}

export interface MarketSummary {
  total_assets: number;
  buy_count: number;
  hold_count: number;
  sell_count: number;
  avg_score: number;
  sentiment: "bullish" | "neutral" | "bearish";
  top_buy_symbol: string | null;
  top_buy_score: number | null;
  updated_at: string;
}

export interface AiAnalysis {
  symbol: string;
  lang: string;
  signal: Signal;
  score: number;
  summary: string;
  bullish: string[];
  bearish: string[];
  confidence: "low" | "medium" | "high";
  generated_at: string;
}

export interface WatchlistResponse {
  symbols: string[];
}
