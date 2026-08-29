# Signal Terminal — Spec

Analysiert Aktien, ETFs und Kryptos und liefert KAUFEN / HALTEN / VERKAUFEN Signale.

## Datenquelle
- Echte Kurse: Yahoo Finance chart API (`query1.finance.yahoo.com/v8/finance/chart/{symbol}`, range 1y, interval 1d) — auch für Krypto (`BTC-USD`).
- Cache: Mongo `quote_cache`, TTL 900s.
- Katalog: 24 Assets in `backend/lib/market.py` (CATALOG) — 11 Aktien, 6 ETFs, 7 Kryptos.

## Scoring (backend/lib/market.py::analyze)
Start 50; +/- für Kurs vs SMA50/SMA200, Golden/Death Cross, RSI(14) über/unter 70/30, Momentum 30d/90d, Volatilität > 70 %.
Ergebnis 0–100 → BUY >= 62, SELL <= 40, sonst HOLD.

## API (alle auf api_router, /api)
- `GET /api/assets?type=all|stock|etf|crypto&q=&watchlist_only=` → AssetSummary[] (nach Score sortiert)
- `GET /api/assets/{symbol}` → AssetDetail (inkl. 180 Tage history, reasons) — 404 bei unbekanntem Symbol
- `POST /api/assets/{symbol}/analysis` `{lang: "de"|"en", refresh: bool}` → AiAnalysis (Claude Sonnet 4.5 via EMERGENT_LLM_KEY; Fallback-Text ohne Key/bei Fehler; Cache in `ai_analyses`)
- `GET /api/market/summary` → MarketSummary
- `GET /api/watchlist`, `POST /api/watchlist {symbol}`, `DELETE /api/watchlist/{symbol}` → `{symbols: []}` (single-user, owner "default", Mongo `watchlist`)

## Frontend
- `/` Dashboard: KPI-Karten, Filter-Tabs (Alle/Aktien/ETFs/Kryptos/Watchlist), Suche, Asset-Tabelle mit Score + Signal-Badge + Stern-Toggle, Watchlist-Panel.
- `/asset/:symbol` Detail: Kursverlauf (recharts, 180 Tage, SMA-Referenzlinien), technische Kennzahlen, Signal-Begründung, Button „KI-Analyse generieren".
- DE/EN Umschalter + Theme-Toggle im Header (dark by default), i18n in `src/lib/i18n.tsx`.

## Auth
Keine — kein Login, Watchlist ist global (single user).
