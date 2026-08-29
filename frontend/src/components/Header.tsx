import { Link } from "react-router-dom";
import { Activity, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function Header() {
  const { lang, setLang, t } = useI18n();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <header
      data-testid="app-header"
      className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          data-testid="header-home-link"
          className="group flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-80"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Activity className="size-5" strokeWidth={2.4} />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-base font-semibold tracking-tight">
              {t("app_title")}
            </span>
            <span className="hidden text-[11px] uppercase tracking-widest text-muted-foreground sm:block">
              Asset Intelligence
            </span>
          </span>
        </Link>

        <span
          data-testid="live-indicator"
          className="ml-auto hidden items-center gap-2 rounded-full border border-border px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:inline-flex"
        >
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse-dot" />
          {t("live_data")}
        </span>

        <div
          data-testid="lang-switcher"
          className="flex items-center gap-0.5 rounded-lg border border-border p-0.5"
        >
          {(["de", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              data-testid={`lang-btn-${l}`}
              onClick={() => setLang(l)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-colors duration-150",
                lang === l
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l}
            </button>
          ))}
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("theme_toggle")}
          data-testid="theme-toggle-btn"
          onClick={() => setDark((v) => !v)}
        >
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>
    </header>
  );
}
