import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, Search } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import {
  DisbursementStatusLabel,
  EmptyState,
  TestnetNotice,
  statusKeyFor,
  type StatusKey,
} from "../components/ui/data";
import { INPUT_CLASSES } from "../components/ui/controls";
import { useChainData } from "../hooks/useChainData";
import { shortAddr } from "../services/format";
import { assetForSac, formatAssetAmount } from "../services/assets";
import { categoryLabelByCode } from "../services/categories";
import { POLICY, FUND_META } from "../services/config";

function dateOnly(unixSeconds: bigint | number): string {
  const secs = Number(unixSeconds);
  if (!Number.isFinite(secs) || secs <= 0) return "—";
  return new Date(secs * 1000).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type Filter = "all" | StatusKey;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending_approval", label: "Pending approval" },
  { key: "ready_for_execution", label: "Ready" },
  { key: "paid", label: "Paid" },
  { key: "cancelled", label: "Cancelled" },
];

export function DisbursementsPage() {
  const { fund, disbursements, loading } = useChainData();
  const threshold = fund?.threshold ?? POLICY.threshold;
  const [filter, setFilter] = useState<Filter>("all");
  const [assetFilter, setAssetFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const assetSacs = fund?.assets ?? [];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...disbursements]
      .sort((a, b) => (a.id < b.id ? 1 : -1))
      .filter((d) => {
        const key = statusKeyFor(d, threshold);
        if (filter !== "all" && key !== filter) return false;
        if (assetFilter !== "all" && d.asset !== assetFilter) return false;
        if (!q) return true;
        const code = assetForSac(d.asset).code.toLowerCase();
        return (
          d.purpose.toLowerCase().includes(q) ||
          d.recipient.toLowerCase().includes(q) ||
          d.resolution_ref.toLowerCase().includes(q) ||
          `#${d.id.toString()}`.includes(q) ||
          categoryLabelByCode(d.category).toLowerCase().includes(q) ||
          code.includes(q)
        );
      });
  }, [disbursements, filter, assetFilter, query, threshold]);

  return (
    <AppShell
      title="Requests"
      actions={
        <Link
          to="/disbursements/new"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#FDFCFA] bg-[#202923] hover:bg-[#2A352F] rounded-[5px] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create request</span>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            Disbursement requests
          </h1>
          <p className="text-[14.5px] text-[#4B544E]">
            Expenditure requests from creation through signatory approval and payment. Each
            request keeps its original asset and amount.
          </p>
        </div>

        <TestnetNotice />

        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#66706A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, recipient, asset, category, or reference"
            aria-label="Search requests"
            className={`${INPUT_CLASSES} pl-10`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter requests by status">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer ${
                  filter === f.key
                    ? "bg-[#202923] text-[#FDFCFA]"
                    : "bg-[#EDEAE0] text-[#3A453F] hover:text-[#202923]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter requests by asset">
            {[{ sac: "all", code: "All assets" }, ...assetSacs.map((sac) => ({ sac, code: assetForSac(sac).code }))].map(
              (a) => (
                <button
                  key={a.sac}
                  type="button"
                  role="tab"
                  aria-selected={assetFilter === a.sac}
                  onClick={() => setAssetFilter(a.sac)}
                  className={`px-3.5 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer border ${
                    assetFilter === a.sac
                      ? "border-[#27664F] bg-[#DDE8DF] text-[#27664F]"
                      : "border-[#DDE8DF] bg-[#FDFCFA] text-[#4B544E] hover:text-[#202923]"
                  }`}
                >
                  {a.code}
                </button>
              ),
            )}
          </div>
        </div>

        {rows.length === 0 && !loading ? (
          <EmptyState
            title={query || filter !== "all" || assetFilter !== "all" ? "No requests match this view" : "No requests yet"}
            description="When the fund administrator creates a disbursement request, it appears here with its live approval state."
          />
        ) : (
          <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] overflow-hidden">
            <p className="border-b border-[#E7E3D6] bg-[#F7F6F0] px-4 py-2 text-[11.5px] text-[#66706A] lg:hidden">
              Swipe sideways to see all columns.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[940px] text-left">
                <thead>
                  <tr className="bg-[#F7F6F0] border-b border-[#DDE8DF] text-[12px] text-[#4B544E]">
                    <th className="px-5 py-3 font-medium">Request</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Asset</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Recipient</th>
                    <th className="px-5 py-3 font-medium">Approvals</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEE4]">
                  {rows.map((d) => {
                    const asset = assetForSac(d.asset);
                    return (
                      <tr key={d.id.toString()} className="text-[13.5px] hover:bg-[#FAFAF8]">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#202923]">{d.purpose}</p>
                          <p className="font-mono text-[12px] text-[#66706A]">
                            #{d.id.toString()} · {d.resolution_ref}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-[#3A453F]">{categoryLabelByCode(d.category)}</td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center rounded-[4px] border border-[#C9D3CA] px-2 py-0.5 text-[12px] font-semibold text-[#202923]">
                            {asset.code}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-mono font-medium text-[#202923] tabular-nums whitespace-nowrap">
                          {formatAssetAmount(asset, d.amount)} {asset.code}
                        </td>
                        <td className="px-5 py-4 font-mono text-[12px] text-[#3A453F]">
                          {shortAddr(d.recipient)}
                        </td>
                        <td className="px-5 py-4 font-mono tabular-nums text-[#3A453F]">
                          {d.approvals} / {threshold}
                        </td>
                        <td className="px-5 py-4">
                          <DisbursementStatusLabel record={d} threshold={threshold} />
                        </td>
                        <td className="px-5 py-4 text-[#3A453F] whitespace-nowrap">
                          {dateOnly(d.created_at)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/disbursements/${d.id.toString()}`}
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#27664F] hover:text-[#153D32] whitespace-nowrap"
                          >
                            Review <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-[12.5px] text-[#66706A]">
          Requests are immutable once created — no contract function edits the asset, recipient,
          amount, category, purpose or reference afterwards. {FUND_META.shortName}.
        </p>
      </div>
    </AppShell>
  );
}
