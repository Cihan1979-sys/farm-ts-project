from typing import List, Literal, Optional

from pydantic import BaseModel

AssetType = Literal["stock", "etf", "crypto"]
Signal = Literal["BUY", "HOLD", "SELL"]


class ScoreReason(BaseModel):
    key: str
    impact: Literal["positive", "negative", "neutral"]


class AssetSummary(BaseModel):
    symbol: str
    name: str
    type: AssetType
    currency: str
    price: float
    change_percent: float
    score: float
    signal: Signal
    rsi: Optional[float] = None
    momentum_30d: Optional[float] = None
    in_watchlist: bool = False


class PricePoint(BaseModel):
    date: str
    close: float


class AssetDetail(BaseModel):
    symbol: str
    name: str
    type: AssetType
    currency: str
    price: float
    change_percent: float
    score: float
    signal: Signal
    rsi: Optional[float] = None
    sma50: Optional[float] = None
    sma200: Optional[float] = None
    momentum_30d: Optional[float] = None
    momentum_90d: Optional[float] = None
    volatility: Optional[float] = None
    reasons: List[ScoreReason] = []
    history: List[PricePoint] = []
    in_watchlist: bool = False


class MarketSummary(BaseModel):
    total_assets: int
    buy_count: int
    hold_count: int
    sell_count: int
    avg_score: float
    sentiment: Literal["bullish", "neutral", "bearish"]
    top_buy_symbol: Optional[str] = None
    top_buy_score: Optional[float] = None
    updated_at: str


class AiAnalysisRequest(BaseModel):
    lang: Literal["de", "en"] = "de"
    refresh: bool = False


class AiAnalysis(BaseModel):
    symbol: str
    lang: str
    signal: Signal
    score: float
    summary: str
    bullish: List[str] = []
    bearish: List[str] = []
    confidence: Literal["low", "medium", "high"] = "medium"
    generated_at: str


class WatchlistResponse(BaseModel):
    symbols: List[str]
