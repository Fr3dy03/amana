import deployment from "../config/deployment.json";
import fundConfig from "../config/fund.config.json";

/**
 * Public deployment configuration for the AMANA Testnet prototype.
 * Everything here is public information (contract + asset addresses, tx hashes,
 * public account addresses). No secrets exist anywhere in the web app.
 */
export const CONTRACT_ID: string = deployment.contractId;
export const FUND_ID_ONCHAIN: string = deployment.fundId;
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
