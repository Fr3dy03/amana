import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AssetStats, Disbursement, FundConfig } from "@amana/contract-client";
import {
  describeError,
  fetchAllDisbursements,
  fetchFundConfig,
  fetchStats,
} from "../services/stellar";
import { fetchAuditEvents, type AuditEvent } from "../services/events";

export interface ChainData {
  fund: FundConfig | null;
  /** Per-asset accounting snapshots for every approved asset (never summed). */
  stats: AssetStats[] | null;
  disbursements: Disbursement[];
  events: AuditEvent[];
  eventsComplete: boolean;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  lastLoadedAt: Date | null;
  refresh: () => Promise<void>;
}

/** Find the accounting snapshot for one asset SAC address. */
export function statsForAsset(stats: AssetStats[] | null, sac: string): AssetStats | null {
  if (!stats) return null;
  return stats.find((s) => s.asset === sac) ?? null;
}

const ChainDataContext = createContext<ChainData | null>(null);

const REFRESH_INTERVAL_MS = 15_000;

export function ChainDataProvider({ children }: { children: ReactNode }) {
  const [fund, setFund] = useState<FundConfig | null>(null);
  const [stats, setStats] = useState<AssetStats[] | null>(null);
  const [disbursements, setDisbursements] = useState<Disbursement[]>([]);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [eventsComplete, setEventsComplete] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastLoadedAt, setLastLoadedAt] = useState<Date | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const [fundRes, statsRes] = await Promise.all([fetchFundConfig(), fetchStats()]);
      const [disbRes, trail] = await Promise.all([
        fetchAllDisbursements(),
        fetchAuditEvents().catch(() => ({ events: [], complete: false })),
      ]);
      setFund(fundRes);
      setStats(statsRes);
      setDisbursements(disbRes);
      setEvents(trail.events);
      setEventsComplete(trail.complete);
      setError(null);
      setLastLoadedAt(new Date());
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const value = useMemo<ChainData>(
    () => ({
      fund,
      stats,
      disbursements,
      events,
      eventsComplete,
      loading,
      refreshing,
      error,
      lastLoadedAt,
      refresh,
    }),
    [
      fund,
      stats,
      disbursements,
      events,
      eventsComplete,
      loading,
      refreshing,
      error,
      lastLoadedAt,
      refresh,
    ],
  );

  return <ChainDataContext.Provider value={value}>{children}</ChainDataContext.Provider>;
}

export function useChainData(): ChainData {
  const ctx = useContext(ChainDataContext);
  if (!ctx) throw new Error("useChainData must be used inside <ChainDataProvider>");
  return ctx;
}

// ---------------------------------------------------------------------------
// Role derivation from the connected wallet + on-chain fund config
// ---------------------------------------------------------------------------

export type Role =
  | { kind: "disconnected" }
  | { kind: "admin" }
  | { kind: "signatory"; index: number }
  | { kind: "observer" };

export function roleFor(address: string | null, fund: FundConfig | null): Role {
  if (!address) return { kind: "disconnected" };
  if (!fund) return { kind: "observer" };
  if (address === fund.admin) return { kind: "admin" };
  const index = fund.signatories.findIndex((s) => s === address);
  if (index >= 0) return { kind: "signatory", index };
  return { kind: "observer" };
}
