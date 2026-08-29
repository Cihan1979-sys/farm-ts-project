import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type { WatchlistResponse } from "@/lib/types";

export function useWatchlist() {
  return useQuery({
    queryKey: ["watchlist"],
    queryFn: () => apiGet<WatchlistResponse>("/watchlist"),
    retry: 1,
  });
}

export function useToggleWatchlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ symbol, active }: { symbol: string; active: boolean }) =>
      active
        ? apiDelete<WatchlistResponse>(`/watchlist/${encodeURIComponent(symbol)}`)
        : apiPost<WatchlistResponse>("/watchlist", { symbol }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["watchlist"] });
      void qc.invalidateQueries({ queryKey: ["assets"] });
      void qc.invalidateQueries({ queryKey: ["asset"] });
    },
  });
}
