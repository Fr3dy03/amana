import { AppShell } from "../components/layout/AppShell";
import { TestnetNotice } from "../components/ui/data";
import { useChainData, statsForAsset } from "../hooks/useChainData";
import { assetByCode, assetForSac, formatAssetAmount, parsePlanAmountUsdc } from "../services/assets";
import { categoryLabelByCode } from "../services/categories";
import { FUND_META, IS_LOCAL_FUND } from "../services/config";

const COLORS = ["#27664F", "#202923", "#27664F", "#6F7A74", "#3D4640", "#E3E6DC"] as const;

export function AllocationsPage() {
  const { fund, disbursements, stats } = useChainData();
  const usdcSac = fund?.assets.find((sac) => assetForSac(sac).code === "USDC") ?? fund?.assets[0] ?? "";
  const usdcAsset = usdcSac ? assetForSac(usdcSac) : assetByCode("USDC");
  const usdcStats = usdcSac ? statsForAsset(stats, usdcSac) : null;
  const fmt = (v: bigint) => (usdcAsset ? formatAssetAmount(usdcAsset, v) : v.toString());

  const rows = (IS_LOCAL_FUND ? [] : FUND_META.allocations).map((a, i) => {
    const parsed = parsePlanAmountUsdc(a.assignedUsdc);
    const assigned = parsed.ok ? parsed.value : 0n;
    let spent = 0n;
    let reserved = 0n;
    for (const d of disbursements) {
      if (categoryLabelByCode(d.category) !== a.label) continue;
      if (d.asset !== usdcSac) continue; // the plan is USDC-denominated; other assets are never mixed in
      if (d.status === 1) spent += d.amount;
      else if (d.status === 0) reserved += d.amount;
    }
    return {
      label: a.label,
      description: a.description,
      assigned,
      spent,
      reserved,
      color: COLORS[i % COLORS.length] ?? "#E3E6DC",
    };
  });

  const totals = rows.reduce(
    (acc, r) => ({
      assigned: acc.assigned + r.assigned,
      spent: acc.spent + r.spent,
      reserved: acc.reserved + r.reserved,
    }),
    { assigned: 0n, spent: 0n, reserved: 0n },
  );

  if (IS_LOCAL_FUND) {
    return (
      <AppShell title="Allocations">
        <div className="max-w-xl rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 text-[13.5px] leading-[1.6] text-[#4B544E]">
          No budget plan is defined for the locally deployed fund in this browser. The demo
          budget plan belongs to the bundled Maji Bora demonstration fund.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Allocations">
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            Allocations
          </h1>
          <p className="max-w-2xl text-[14px] leading-[1.6] text-[#4B544E]">
            USDC plan against on-chain spending. Display only — the contract enforces per-asset
            availability, not category budgets.
          </p>
        </div>

        <TestnetNotice compact />
        <div className="space-y-4">
          {rows.map((r) => {
            const committed = r.spent + r.reserved;
            const remaining = r.assigned - committed;
            const pctAssigned =
              r.assigned > 0n
                ? Math.min(100, Number((committed * 100n) / r.assigned))
                : committed > 0n
                  ? 100
                  : 0;
            const pctSpent =
              r.assigned > 0n
                ? Math.min(100, Number((r.spent * 100n) / r.assigned))
                : r.spent > 0n
                  ? 100
                  : 0;
            return (
              <div
                key={r.label}
                className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="mt-1 inline-block w-3 h-3 rounded-[2px] shrink-0"
                      style={{ backgroundColor: r.color }}
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#202923]">{r.label}</h2>
                      <p className="text-[12.5px] text-[#66706A]">{r.description}</p>
                    </div>
                  </div>
                  <p className="font-mono text-[13px] text-[#3A453F] tabular-nums whitespace-nowrap">
                    <span className="font-semibold text-[#202923]">{fmt(committed)}</span>{" "}
                    committed of {fmt(r.assigned)} planned USDC
                  </p>
                </div>

                <div className="h-[5px] w-full overflow-hidden rounded-[1px] bg-[#E7E3D6]">
                  <div className="flex h-full">
                    <div style={{ width: `${pctSpent}%`, backgroundColor: "#27664F" }} className="h-full" />
                    <div
                      style={{
                        width: `${Math.max(0, pctAssigned - pctSpent)}%`,
                        backgroundColor: "#D9B36C",
                      }}
                      className="h-full"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12.5px] text-[#4B544E]">
                  <span>
                    Spent:{" "}
                    <span className="font-mono font-medium text-[#202923] tabular-nums">
                      {fmt(r.spent)}
                    </span>
                  </span>
                  <span>
                    Reserved:{" "}
                    <span className="font-mono font-medium text-[#202923] tabular-nums">
                      {fmt(r.reserved)}
                    </span>
                  </span>
                  <span>
                    Remaining:{" "}
                    <span
                      className={`font-mono font-medium tabular-nums ${
                        remaining < 0n ? "text-[#153D32]" : "text-[#202923]"
                      }`}
                    >
                      {fmt(remaining)}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-[13px]">
            <div>
              <p className="text-[#66706A]">Planned budget (USDC)</p>
              <p className="font-display mt-1 text-[22px] font-semibold tabular-nums text-[#202923]">
                {fmt(totals.assigned)} USDC
              </p>
            </div>
            <div>
              <p className="text-[#66706A]">Spent (paid USDC on-chain)</p>
              <p className="font-display mt-1 text-[22px] font-semibold tabular-nums text-[#202923]">
                {fmt(totals.spent)} USDC
              </p>
            </div>
            <div>
              <p className="text-[#66706A]">Reserved (pending USDC)</p>
              <p className="font-display mt-1 text-[22px] font-semibold tabular-nums text-[#202923]">
                {fmt(totals.reserved)} USDC
              </p>
            </div>
            <div>
              <p className="text-[#66706A]">Live USDC contract balance</p>
              <p className="font-display mt-1 text-[22px] font-semibold tabular-nums text-[#27664F]">
                {usdcStats ? fmt(usdcStats.token_balance) : "—"} USDC
              </p>
            </div>
          </div>
          <p className="mt-4 border-t border-[#E7E3D6] pt-3 text-[12px] text-[#66706A]">
            All names, categories and budgets are fictional demonstration data. Amounts use the
            asset&apos;s verified on-chain decimals (USDC: 7 decimals). No currency conversion is
            applied anywhere.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
