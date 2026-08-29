import json
import os
import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from lib.db import db
from lib.market import BY_SYMBOL, CATALOG, analyze, get_quote, get_quotes
from models.assets import (
    AiAnalysis,
    AiAnalysisRequest,
    AssetDetail,
    AssetSummary,
    MarketSummary,
)

router = APIRouter()


async def watchlist_symbols() -> set[str]:
    doc = await db.watchlist.find_one({"owner": "default"})
    return set(doc.get("symbols", [])) if doc else set()


@router.get("/assets", response_model=list[AssetSummary])
async def list_assets(
    type: str = Query("all"),
    q: Optional[str] = Query(None),
    watchlist_only: bool = Query(False),
):
    if type not in ("all", "stock", "etf", "crypto"):
        raise HTTPException(status_code=400, detail="invalid type filter")

    wl = await watchlist_symbols()
    catalog = [a for a in CATALOG if type == "all" or a["type"] == type]
    if q:
        needle = q.lower()
        catalog = [a for a in catalog if needle in a["symbol"].lower() or needle in a["name"].lower()]
    if watchlist_only:
        catalog = [a for a in catalog if a["symbol"] in wl]
    if not catalog:
        return []

    quotes = await get_quotes([a["symbol"] for a in catalog])
    out: list[AssetSummary] = []
    for a in catalog:
        quote = quotes.get(a["symbol"])
        if not quote:
            continue
        metrics = analyze(quote)
        out.append(
            AssetSummary(
                symbol=a["symbol"],
                name=a["name"],
                type=a["type"],
                currency=quote["currency"],
                price=round(quote["price"], 4),
                change_percent=round(quote["change_percent"], 2),
                score=metrics["score"],
                signal=metrics["signal"],
                rsi=metrics["rsi"],
                momentum_30d=metrics["momentum_30d"],
                in_watchlist=a["symbol"] in wl,
            )
        )
    out.sort(key=lambda x: x.score, reverse=True)
    return out


@router.get("/market/summary", response_model=MarketSummary)
async def market_summary():
    quotes = await get_quotes([a["symbol"] for a in CATALOG])
    scored = []
    for a in CATALOG:
        quote = quotes.get(a["symbol"])
        if not quote:
            continue
        m = analyze(quote)
        scored.append((a["symbol"], m["score"], m["signal"]))

    if not scored:
        return MarketSummary(
            total_assets=0,
            buy_count=0,
            hold_count=0,
            sell_count=0,
            avg_score=0.0,
            sentiment="neutral",
            updated_at=datetime.now(timezone.utc).isoformat(),
        )

    avg = sum(s[1] for s in scored) / len(scored)
    top = max(scored, key=lambda s: s[1])
    return MarketSummary(
        total_assets=len(scored),
        buy_count=sum(1 for s in scored if s[2] == "BUY"),
        hold_count=sum(1 for s in scored if s[2] == "HOLD"),
        sell_count=sum(1 for s in scored if s[2] == "SELL"),
        avg_score=round(avg, 1),
        sentiment="bullish" if avg >= 58 else "bearish" if avg <= 44 else "neutral",
        top_buy_symbol=top[0],
        top_buy_score=top[1],
        updated_at=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/assets/{symbol}", response_model=AssetDetail)
async def get_asset(symbol: str):
    meta = BY_SYMBOL.get(symbol)
    if not meta:
        raise HTTPException(status_code=404, detail="asset not found")
    quote = await get_quote(symbol)
    if not quote:
        raise HTTPException(status_code=503, detail="market data unavailable")
    m = analyze(quote)
    wl = await watchlist_symbols()
    return AssetDetail(
        symbol=symbol,
        name=meta["name"],
        type=meta["type"],
        currency=quote["currency"],
        price=round(quote["price"], 4),
        change_percent=round(quote["change_percent"], 2),
        history=quote["history"][-180:],
        in_watchlist=symbol in wl,
        **m,
    )


def _fallback_analysis(symbol: str, meta: dict, m: dict, lang: str) -> AiAnalysis:
    if lang == "de":
        summary = (
            f"{meta['name']} erreicht einen technischen Score von {m['score']}/100, "
            f"daraus folgt das Signal {m['signal']}. Die KI-Begründung ist derzeit nicht "
            "verfügbar, die Kennzahlen unten bleiben gültig."
        )
    else:
        summary = (
            f"{meta['name']} scores {m['score']}/100 on technical factors, which maps to a "
            f"{m['signal']} signal. The AI narrative is currently unavailable; the metrics below still apply."
        )
    return AiAnalysis(
        symbol=symbol,
        lang=lang,
        signal=m["signal"],
        score=m["score"],
        summary=summary,
        bullish=[r["key"] for r in m["reasons"] if r["impact"] == "positive"],
        bearish=[r["key"] for r in m["reasons"] if r["impact"] == "negative"],
        confidence="low",
        generated_at=datetime.now(timezone.utc).isoformat(),
    )


@router.post("/assets/{symbol}/analysis", response_model=AiAnalysis)
async def ai_analysis(symbol: str, payload: AiAnalysisRequest):
    meta = BY_SYMBOL.get(symbol)
    if not meta:
        raise HTTPException(status_code=404, detail="asset not found")
    quote = await get_quote(symbol)
    if not quote:
        raise HTTPException(status_code=503, detail="market data unavailable")
    m = analyze(quote)

    if not payload.refresh:
        cached = await db.ai_analyses.find_one({"symbol": symbol, "lang": payload.lang})
        if cached and cached.get("signal") == m["signal"]:
            cached.pop("_id", None)
            return AiAnalysis(**cached)

    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        return _fallback_analysis(symbol, meta, m, payload.lang)

    language = "Deutsch" if payload.lang == "de" else "English"
    facts = {
        "name": meta["name"],
        "symbol": symbol,
        "asset_class": meta["type"],
        "price": round(quote["price"], 2),
        "currency": quote["currency"],
        "change_percent_today": round(quote["change_percent"], 2),
        "technical_score": m["score"],
        "rule_based_signal": m["signal"],
        "rsi_14": m["rsi"],
        "sma50": m["sma50"],
        "sma200": m["sma200"],
        "momentum_30d_pct": m["momentum_30d"],
        "momentum_90d_pct": m["momentum_90d"],
        "annualised_volatility_pct": m["volatility"],
    }

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage

        chat = LlmChat(
            api_key=key,
            session_id=f"analysis-{symbol}-{payload.lang}",
            system_message=(
                "You are a sober, factual investment analyst. You never promise returns and always "
                "note that this is not financial advice. Answer ONLY with a compact JSON object, no "
                "markdown fences, with keys: summary (string, 3-4 sentences), bullish (array of 3 short "
                "strings), bearish (array of 3 short strings), confidence (one of low|medium|high)."
            ),
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        reply = await chat.send_message(
            UserMessage(
                text=(
                    f"Write the analysis in {language}. Explain WHY the rule-based signal "
                    f"{m['signal']} is plausible for this asset, based strictly on these facts:\n"
                    f"{json.dumps(facts)}"
                )
            )
        )
        text = reply if isinstance(reply, str) else str(reply)
        match = re.search(r"\{.*\}", text, re.S)
        data = json.loads(match.group(0)) if match else {}
        result = AiAnalysis(
            symbol=symbol,
            lang=payload.lang,
            signal=m["signal"],
            score=m["score"],
            summary=str(data.get("summary") or "").strip() or _fallback_analysis(symbol, meta, m, payload.lang).summary,
            bullish=[str(x) for x in (data.get("bullish") or [])][:4],
            bearish=[str(x) for x in (data.get("bearish") or [])][:4],
            confidence=data.get("confidence") if data.get("confidence") in ("low", "medium", "high") else "medium",
            generated_at=datetime.now(timezone.utc).isoformat(),
        )
    except Exception:
        return _fallback_analysis(symbol, meta, m, payload.lang)

    await db.ai_analyses.replace_one(
        {"symbol": symbol, "lang": payload.lang}, result.model_dump(), upsert=True
    )
    return result
