from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from lib.db import db
from lib.market import BY_SYMBOL
from models.assets import WatchlistResponse

router = APIRouter()


class WatchlistAdd(BaseModel):
    symbol: str


async def _current() -> list[str]:
    doc = await db.watchlist.find_one({"owner": "default"})
    return list(doc.get("symbols", [])) if doc else []


@router.get("/watchlist", response_model=WatchlistResponse)
async def get_watchlist():
    return WatchlistResponse(symbols=await _current())


@router.post("/watchlist", response_model=WatchlistResponse)
async def add_to_watchlist(payload: WatchlistAdd):
    if payload.symbol not in BY_SYMBOL:
        raise HTTPException(status_code=404, detail="asset not found")
    symbols = await _current()
    if payload.symbol not in symbols:
        symbols.append(payload.symbol)
    await db.watchlist.replace_one(
        {"owner": "default"}, {"owner": "default", "symbols": symbols}, upsert=True
    )
    return WatchlistResponse(symbols=symbols)


@router.delete("/watchlist/{symbol}", response_model=WatchlistResponse)
async def remove_from_watchlist(symbol: str):
    symbols = [s for s in await _current() if s != symbol]
    await db.watchlist.replace_one(
        {"owner": "default"}, {"owner": "default", "symbols": symbols}, upsert=True
    )
    return WatchlistResponse(symbols=symbols)
