import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { EmptyState, TestnetNotice } from "../components/ui/data";
import { Button, INPUT_CLASSES, TxHashLink } from "../components/ui/controls";
import { useChainData } from "../hooks/useChainData";
import { describeAuditEvent, shortDateTime } from "../services/describe";
import { buildAuditCsv, downloadTextFile, auditCsvFilename } from "../services/csv";
import { assetForSac, formatAssetWithCode } from "../services/assets";

type Group = "all" | "deposit" | "created" | "approved" | "paid" | "cancelled";

const GROUPS: { key: Group; label: string }[] = [
  { key: "all", label: "All events" },
  { key: "deposit", label: "Deposits" },
  { key: "created", label: "Requests" },
  { key: "approved", label: "Approvals" },
  { key: "paid", label: "Payments" },
  { key: "cancelled", label: "Cancellations" },
];

const KIND_TO_GROUP: Record<string, Group> = {
  fund_initialized: "all",
  deposit: "deposit",
  disbursement_created: "created",
  disbursement_approved: "approved",
  disbursement_paid: "paid",
  disbursement_cancelled: "cancelled",
};

export function ActivityPage() {
  const { fund, events, disbursements, eventsComplete, loading } = useChainData();
  const [group, setGroup] = useState<Group>("all");
  const [assetFilter, setAssetFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [exported, setExported] = useState(false);

  const pending = useMemo(() => disbursements.filter((d) => d.status === 0), [disbursements]);
  const assetSacs = fund?.assets ?? [];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...events]
      .reverse()
      .map((ev) => ({ ev, d: describeAuditEvent(ev, fund) }))
      .filter(({ ev, d }) => {
        if (group !== "all" && KIND_TO_GROUP[ev.kind] !== group) return false;
        if (assetFilter !== "all") {
          // Asset-specific events must match; asset-agnostic events (init, approvals) are hidden in a single-asset view.
          if (ev.asset !== assetFilter) return false;
        }
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.detail.toLowerCase().includes(q) ||
          (d.amount ?? "").toLowerCase().includes(q) ||
          (d.assetCode ?? "").toLowerCase().includes(q)
        );
      });
  }, [events, fund, group, assetFilter, query]);

  function exportCsv() {
    const csv = buildAuditCsv(events, disbursements);
    downloadTextFile(auditCsvFilename(), csv, "text/csv");
    setExported(true);
    window.setTimeout(() => setExported(false), 2000);
  }

  return (
    <AppShell
      title="Activity & audit trail"
      actions={
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          {exported ? "Exported ✓" : "Export CSV"}
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            Activity and audit trail
          </h1>
          <p className="text-[14.5px] text-[#4B544E]">
            Chronological log of contract events, each tied to its Stellar Testnet transaction and
            to the original asset.
          </p>
        </div>

        <TestnetNotice
          compact
          message="Every row below is rebuilt from contract events on Stellar Testnet, preserves the asset identity, and links to its transaction hash."
        />

        {!eventsComplete && (
          <p className="rounded-[6px] border border-[#E9DCC2] bg-[#F7EFDF] px-3.5 py-2.5 text-[12.5px] text-[#8A6428]">
            The public RPC retains contract events for a limited window, so some older events may
            not be listed here. Disbursement records and balances remain complete from contract
            state — see the verification page.
          </p>
        )}

        {pending.length > 0 && (
          <div className="rounded-[10px] border border-[#E9DCC2] bg-[#F7EFDF]/60 px-4 py-3 text-[13px] text-[#8A6428] space-y-1">
            <p className="font-semibold">Pending — reserved, not yet paid</p>
            {pending.map((d) => {
              const asset = assetForSac(d.asset);
              return (
                <p key={d.id.toString()}>
                  Request #{d.id.toString()} · {d.purpose} ·{" "}
                  <span className="font-mono tabular-nums">{formatAssetWithCode(asset, d.amount)}</span>
                </p>
              );
            })}
          </div>
        )}

        <div className="relative max-w-xl">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#66706A]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events, assets, actors, or descriptions"
            aria-label="Search activity"
            className={`${INPUT_CLASSES} pl-10`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter events">
            {GROUPS.map((g) => (
              <button
                key={g.key}
                type="button"
                role="tab"
                aria-selected={group === g.key}
                onClick={() => setGroup(g.key)}
                className={`px-3.5 py-1.5 rounded-[5px] text-[13px] font-medium transition-colors cursor-pointer ${
                  group === g.key
                    ? "bg-[#202923] text-[#FDFCFA]"
                    : "bg-[#EDEAE0] text-[#3A453F] hover:text-[#202923]"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter events by asset">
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
            title="No events in this view"
            description="Contract activity will appear here as soon as the fund records a deposit or request."
          />
        ) : (
          <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] overflow-hidden">
            <p className="border-b border-[#E7E3D6] bg-[#F7F6F0] px-4 py-2 text-[11.5px] text-[#66706A] lg:hidden">
              Swipe sideways to see all columns.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left">
                <thead>
                  <tr className="bg-[#F7F6F0] border-b border-[#DDE8DF] text-[12px] text-[#4B544E]">
                    <th className="px-5 py-3 font-medium">Event</th>
                    <th className="px-5 py-3 font-medium">Asset</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Origin</th>
                    <th className="px-5 py-3 font-medium">Tx reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEE4]">
                  {rows.map(({ ev, d }) => (
                    <tr key={ev.key} className="text-[13.5px] align-top">
                      <td className="px-5 py-4 max-w-[380px]">
                        <p className="font-semibold text-[#202923]">{d.title}</p>
                        <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[#4B544E]">{d.detail}</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {d.assetCode ? (
                          <span className="inline-flex items-center rounded-[4px] border border-[#C9D3CA] px-2 py-0.5 text-[12px] font-semibold text-[#202923]">
                            {d.assetCode}
                          </span>
                        ) : (
                          <span className="text-[#B9C6BD]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono font-medium text-[#202923] tabular-nums whitespace-nowrap">
                        {d.amount ?? "—"}
                      </td>
                      <td className="px-5 py-4 text-[#3A453F] whitespace-nowrap">
                        {shortDateTime(d.date)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-[12.5px] font-medium text-[#27664F]">
                          On-chain verified
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <TxHashLink hash={d.txHash} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-[12.5px] text-[#66706A] max-w-[86ch]">
          The CSV export contains one row per confirmed on-chain event (with its transaction hash)
          plus clearly-labelled rows for pending requests that have not been paid. Every row keeps
          the asset code, asset contract address, formatted amount and base units. Pending rows
          carry the status “pending — reserved, not yet paid”.
        </p>
      </div>
    </AppShell>
  );
}
