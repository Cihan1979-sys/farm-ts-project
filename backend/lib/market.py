"""Real market data (Yahoo Finance chart API) + technical indicators + BUY/HOLD/SELL scoring."""
from __future__ import annotations

import asyncio
import time
from typing import Any, Optional

import httpx

from lib.db import db

YAHOO_URL = "https://query1.finance.yahoo.com/v8/finance/chart/{sym}"
HEADERS = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}
CACHE_TTL = 900  # seconds

# Catalog: symbol used by the app == Yahoo symbol.
CATALOG: list[dict[str, str]] = [
    {"symbol": "AAPL", "name": "Apple Inc.", "type": "stock"},
    {"symbol": "MSFT", "name": "Microsoft Corp.", "type": "stock"},
    {"symbol": "NVDA", "name": "NVIDIA Corp.", "type": "stock"},
    {"symbol": "AMZN", "name": "Amazon.com Inc.", "type": "stock"},
    {"symbol": "GOOGL", "name": "Alphabet Inc.", "type": "stock"},
    {"symbol": "META", "name": "Meta Platforms Inc.", "type": "stock"},
    {"symbol": "TSLA", "name": "Tesla Inc.", "type": "stock"},
    {"symbol": "SAP", "name": "SAP SE", "type": "stock"},
    {"symbol": "ASML", "name": "ASML Holding N.V.", "type": "stock"},
    {"symbol": "SIE.DE", "name": "Siemens AG", "type": "stock"},
    {"symbol": "ALV.DE", "name": "Allianz SE", "type": "stock"},
    {"symbol": "SPY", "name": "SPDR S&P 500 ETF", "type": "etf"},
    {"symbol": "QQQ", "name": "Invesco Nasdaq 100 ETF", "type": "etf"},
    {"symbol": "VWCE.DE", "name": "Vanguard FTSE All-World", "type": "etf"},
    {"symbol": "IWDA.AS", "name": "iShares MSCI World", "type": "etf"},
    {"symbol": "EUNL.DE", "name": "iShares Core MSCI World", "type": "etf"},
    {"symbol": "GLD", "name": "SPDR Gold Shares ETF", "type": "etf"},
    {"symbol": "BTC-USD", "name": "Bitcoin", "type": "crypto"},
    {"symbol": "ETH-USD", "name": "Ethereum", "type": "crypto"},
    {"symbol": "SOL-USD", "name": "Solana", "type": "crypto"},
    {"symbol": "XRP-USD", "name": "XRP", "type": "crypto"},
    {"symbol": "ADA-USD", "name": "Cardano", "type": "crypto"},
    {"symbol": "DOGE-USD", "name": "Dogecoin", "type": "crypto"},
    {"symbol": "LINK-USD", "name": "Chainlink", "type": "crypto"},
]

BY_SYMBOL = {a["symbol"]: a for a in CATALOG}


def _sma(values: list[float], window: int) -> Optional[float]:
    if len(values) < window:
        return None
    return sum(values[-window:]) / window


def _rsi(values: list[float], period: int = 14) -> Optional[float]:
    if len(values) < period + 1:
        return None
    gains = 0.0
    losses = 0.0
    for i in range(len(values) - period, len(values)):
        diff = values[i] - values[i - 1]
        if diff >= 0:
            gains += diff
        else:
            losses -= diff
    avg_gain = gains / period
    avg_loss = losses / period
    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return 100 - (100 / (1 + rs))


def _pct(new: float, old: float) -> Optional[float]:
    if not old:
        return None
    return (new - old) / old * 100


def _volatility(values: list[float]) -> Optional[float]:
    """Annualised volatility in % from the last 30 daily returns."""
    if len(values) < 31:
        return None
    rets = [
        (values[i] - values[i - 1]) / values[i - 1]
        for i in range(len(values) - 30, len(values))
        if values[i - 1]
    ]
    if not rets:
        return None
    mean = sum(rets) / len(rets)
    var = sum((r - mean) ** 2 for r in rets) / len(rets)
    return (var ** 0.5) * (252 ** 0.5) * 100


async def _fetch_yahoo(clientx: httpx.AsyncClient, symbol: str) -> Optional[dict[str, Any]]:
    try:
        res = await clientx.get(
            YAHOO_URL.format(sym=symbol),
            params={"range": "1y", "interval": "1d"},
            headers=HEADERS,
        )
        if res.status_code != 200:
            return None
        result = res.json().get("chart", {}).get("result")
        if not result:
            return None
        r = result[0]
        meta = r.get("meta", {})
        stamps = r.get("timestamp") or []
        closes_raw = (r.get("indicators", {}).get("quote") or [{}])[0].get("close") or []
        history: list[dict[str, Any]] = []
        for ts, close in zip(stamps, closes_raw):
            if close is None:
                continue
            history.append(
                {
                    "date": time.strftime("%Y-%m-%d", time.gmtime(ts)),
                    "close": round(float(close), 4),
                }
            )
        if len(history) < 30:
            return None
        return {
            "symbol": symbol,
            "currency": meta.get("currency") or "USD",
            "price": float(meta.get("regularMarketPrice") or history[-1]["close"]),
            "change_percent": float(meta.get("regularMarketChangePercent") or 0.0),
            "history": history,
            "fetched_at": time.time(),
        }
    except Exception:
        return None


def analyze(quote: dict[str, Any]) -> dict[str, Any]:
    """Rule-based score 0-100 → BUY / HOLD / SELL."""
    closes = [h["close"] for h in quote["history"]]
    price = quote["price"]
    sma50 = _sma(closes, 50)
    sma200 = _sma(closes, 200)
    rsi = _rsi(closes)
    mom30 = _pct(price, closes[-31]) if len(closes) > 31 else None
    mom90 = _pct(price, closes[-91]) if len(closes) > 91 else None
    vola = _volatility(closes)

    score = 50.0
    reasons: list[dict[str, str]] = []

    if sma50 is not None:
        if price > sma50:
            score += 10
            reasons.append({"key": "above_sma50", "impact": "positive"})
        else:
            score -= 10
            reasons.append({"key": "below_sma50", "impact": "negative"})
    if sma200 is not None:
        if price > sma200:
            score += 12
            reasons.append({"key": "above_sma200", "impact": "positive"})
        else:
            score -= 12
            reasons.append({"key": "below_sma200", "impact": "negative"})
    if sma50 is not None and sma200 is not None:
        if sma50 > sma200:
            score += 8
            reasons.append({"key": "golden_cross", "impact": "positive"})
        else:
            score -= 8
            reasons.append({"key": "death_cross", "impact": "negative"})
    if rsi is not None:
        if rsi < 30:
            score += 10
            reasons.append({"key": "rsi_oversold", "impact": "positive"})
        elif rsi > 70:
            score -= 10
            reasons.append({"key": "rsi_overbought", "impact": "negative"})
        else:
            reasons.append({"key": "rsi_neutral", "impact": "neutral"})
    if mom30 is not None:
        score += max(-12.0, min(12.0, mom30 * 0.8))
        reasons.append(
            {"key": "momentum_30d", "impact": "positive" if mom30 > 0 else "negative"}
        )
    if mom90 is not None:
        score += max(-8.0, min(8.0, mom90 * 0.3))
    if vola is not None and vola > 70:
        score -= 5
        reasons.append({"key": "high_volatility", "impact": "negative"})

    score = round(max(0.0, min(100.0, score)), 1)
    signal = "BUY" if score >= 62 else "SELL" if score <= 40 else "HOLD"

    return {
        "score": score,
        "signal": signal,
        "rsi": round(rsi, 1) if rsi is not None else None,
        "sma50": round(sma50, 2) if sma50 is not None else None,
        "sma200": round(sma200, 2) if sma200 is not None else None,
        "momentum_30d": round(mom30, 2) if mom30 is not None else None,
        "momentum_90d": round(mom90, 2) if mom90 is not None else None,
        "volatility": round(vola, 1) if vola is not None else None,
        "reasons": reasons,
    }


async def get_quote(symbol: str, clientx: Optional[httpx.AsyncClient] = None) -> Optional[dict[str, Any]]:
    """Cached quote+history for one symbol (Mongo cache, 15 min TTL)."""
    cached = await db.quote_cache.find_one({"symbol": symbol})
    if cached and time.time() - cached.get("fetched_at", 0) < CACHE_TTL:
        cached.pop("_id", None)
        return cached

    own = clientx is None
    cx = clientx or httpx.AsyncClient(timeout=15.0)
    try:
        data = await _fetch_yahoo(cx, symbol)
    finally:
        if own:
            await cx.aclose()

    if data is None:
        if cached:
            cached.pop("_id", None)
            return cached  # stale is better than nothing
        return None
    await db.quote_cache.replace_one({"symbol": symbol}, data, upsert=True)
    return data


async def get_quotes(symbols: list[str]) -> dict[str, dict[str, Any]]:
    async with httpx.AsyncClient(timeout=15.0) as cx:
        results = await asyncio.gather(*[get_quote(s, cx) for s in symbols])
    return {r["symbol"]: r for r in results if r}
