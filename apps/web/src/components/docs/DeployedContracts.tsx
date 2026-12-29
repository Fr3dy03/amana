import { ExternalLink } from "lucide-react";
import { CopyButton } from "../ui/controls";
import { CONTRACT_ID } from "../../services/config";
import { assetByCode } from "../../services/assets";

const EXPLORER = "https://stellar.expert/explorer/testnet";

function shortAddress(address: string): string {
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

/**
 * Compact reference strip pinned below the documentation header: the live
 * Testnet fund contract and both approved asset contracts, with explorer
 * links and copy controls.
 */
export function DeployedContractsBar() {
  const usdc = assetByCode("USDC");
  const eurc = assetByCode("EURC");
  const items = [
    { label: "Fund", address: CONTRACT_ID },
    ...(usdc ? [{ label: "USDC SAC", address: usdc.sacAddress }] : []),
    ...(eurc ? [{ label: "EURC SAC", address: eurc.sacAddress }] : []),
  ];

  return (
    <div className="border-b border-[#DDE8DF] bg-[#F7F6F0] no-print">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2.5 sm:px-6">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8A6428]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#27664F]" aria-hidden="true" />
          Live Testnet contracts
        </span>
        {items.map((item) => (
          <span key={item.label} className="inline-flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 text-[11.5px] text-[#66706A]">{item.label}</span>
            <a
              href={`${EXPLORER}/contract/${item.address}`}
              target="_blank"
              rel="noreferrer"
              title={item.address}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#202923] underline decoration-[#B7C9BC] underline-offset-2 hover:text-[#27664F] hover:decoration-[#27664F]"
            >
              {shortAddress(item.address)}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <CopyButton text={item.address} label={`Copy ${item.label} address`} />
          </span>
        ))}
      </div>
    </div>
  );
}
