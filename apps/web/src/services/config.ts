import deployment from "../config/deployment.json";
import fundConfig from "../config/fund.config.json";
import { readActiveFundOverride } from "./activeFund";

/**
 * Public deployment configuration for the AMANA Testnet prototype.
 * Everything here is public information (contract + asset addresses, tx hashes,
 * public account addresses). No secrets exist anywhere in the web app.
 *
 * If a fund was deployed locally from this browser (Fund setup page), the override
 * in localStorage is used instead of the bundled demo deployment.
 */
const localOverride = readActiveFundOverride();

export const CONTRACT_ID: string = localOverride?.contractId ?? deployment.contractId;
export const FUND_ID_ONCHAIN: string = localOverride?.fundId || deployment.fundId;
export const NETWORK_NAME: string = deployment.network;
export const NETWORK_PASSPHRASE: string = deployment.networkPassphrase;
export const RPC_URL: string = deployment.rpcUrl;
export const HORIZON_URL: string =
  (deployment as { horizonUrl?: string }).horizonUrl ?? "https://horizon-testnet.stellar.org";
export const EXPLORER_BASE: string = deployment.explorerBase;
export const DEPLOYED_AT: string = deployment.deployedAt;
export const WASM_SHA256: string = deployment.wasmSha256;

export const ACCOUNTS = deployment.accounts;
export const POLICY = deployment.policy;

export const DEPLOYMENT_TX = {
  uploadWasm: deployment.uploadWasmTxHash,
  deploy: deployment.deployTxHash,
  initialize: deployment.initializeTxHash,
};

/** Demo funding history (present when the demo fund was seeded by scripts). */
export interface DemoFunding {
  swapTxHash?: string;
  swapXlmSpent?: string;
  trustlines?: Record<string, Record<string, string>>;
  deposits?: Record<string, { amount: string; txHash: string; asset: string }>;
  eurcSweeps?: { index: number; public: string; amount: string; txHash: string }[];
}

export const DEMO_FUNDING: DemoFunding =
  "demo" in deployment ? (deployment.demo as DemoFunding) : {};

/** Off-chain display metadata only (never used to authorise anything). */
export const FUND_META = fundConfig;

/**
 * True when this browser is pointed at a fund deployed locally from the app
 * instead of the bundled demo deployment. Pages hide demo-only metadata such as
 * the budget plan and recorded demo funding rows in that case.
 */
export const IS_LOCAL_FUND: boolean = localOverride !== null;
export const ACTIVE_FUND_NAME: string = localOverride?.fundName || FUND_META.fundName;
export const ACTIVE_FUND_SHORT: string = localOverride?.fundName || FUND_META.shortName;
export const ACTIVE_FUND_DEPLOYED_AT: string = localOverride?.deployedAt || DEPLOYED_AT;

/** Display labels for on-chain categories. The enum itself lives on-chain. */
export const CATEGORY_LABELS: Record<string, string> = {
  Water: "Water & Sanitation",
  Education: "Education",
  Health: "Health",
  Energy: "Energy",
  Infrastructure: "Infrastructure",
  Environment: "Environment",
  Enterprise: "Enterprise",
  Other: "Other",
};

export const SITE = {
  name: "AMANA",
  tagline: "One fund. Multiple currencies. Accountable disbursements.",
  description:
    "Amana is a multi-stablecoin community fund management and settlement platform built on Stellar.",
};
