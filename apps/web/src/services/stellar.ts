import { rpc } from "@stellar/stellar-sdk";
import {
  Client,
  type AssetStats,
  type Disbursement,
  type FundConfig,
} from "@amana/contract-client";
import { CONTRACT_ID, RPC_URL, NETWORK_PASSPHRASE, HORIZON_URL } from "./config";
import type { AssetInfo } from "./assets";

/** Shared Soroban RPC server (public Stellar Testnet endpoint). */
export const server = new rpc.Server(RPC_URL);

/** Read-only client: simulations only, no keys, no signing. */
export function readClient(): Client {
  return new Client({
    contractId: CONTRACT_ID,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
}

interface RustResult<T> {
  isOk(): boolean;
  unwrap(): T;
  unwrapErr(): { message: string };
}

function isRustResult<T>(value: unknown): value is RustResult<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as RustResult<T>).isOk === "function"
  );
}

/** Unwrap a Rust Result<T, Error> returned by the contract bindings. */
export function unwrapContractResult<T>(value: T | RustResult<T>): T {
  if (isRustResult<T>(value)) {
    if (!value.isOk()) {
      throw new ContractError(value.unwrapErr().message);
    }
    return value.unwrap();
  }
  return value;
}

export class ContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContractError";
  }
}

const ERROR_HUMAN: Record<string, string> = {
  AlreadyInitialized: "This fund contract is already initialized.",
  NotInitialized: "The fund contract has not been initialized yet.",
  InvalidThreshold: "The approval threshold is invalid for the signatory set.",
  InvalidSignatories: "The signatory list is invalid (empty, duplicated or too large).",
  InvalidAmount: "The amount is invalid (it must be greater than zero).",
  InvalidRecipient: "The recipient address cannot be the fund contract itself.",
  InvalidInput: "Some of the text fields are empty or too long.",
  InsufficientAvailable:
    "The fund's available balance for this asset is too low for this amount (pending requests reserve funds per asset).",
  Unauthorized: "This wallet is not authorised to perform that action.",
  RequestNotFound: "That disbursement request does not exist on-chain.",
  NotPending: "This request is no longer pending (it was already paid or cancelled).",
  AlreadyApproved: "This signatory has already approved this request.",
  ThresholdNotMet:
    "Execution refused by the contract: the required signatory threshold has not been reached.",
  DuplicateRequest:
    "An identical request (same asset, recipient, amount and resolution) is already pending.",
  InsufficientBalance: "The fund balance is insufficient for this payment.",
  CancellationNotAllowed: "Only the fund administrator can cancel requests.",
  InvalidToken: "The configured token contract is not a valid SEP-41 token.",
  InvalidAssets: "The approved asset list is invalid (empty, duplicated or too large).",
  AssetNotApproved: "This asset is not on the fund's approved stablecoin allowlist.",
};

/** Turn any thrown error into an understandable sentence. */
export function describeError(err: unknown): string {
  const raw =
    err instanceof Error ? err.message : typeof err === "string" ? err : JSON.stringify(err);
  const text = raw ?? "Unknown error";
  for (const [code, human] of Object.entries(ERROR_HUMAN)) {
    if (text.includes(code)) return human;
  }
  if (/reject|decline|denied|cancel/i.test(text)) {
    return "Signature request was rejected in the wallet.";
  }
  if (/timeout|timed out/i.test(text)) {
    return "The network did not respond in time. The transaction may still confirm — check its hash.";
  }
  return text.length > 300 ? `${text.slice(0, 300)}…` : text;
}

// ---------------------------------------------------------------------------
// Read helpers (verified on-chain state — the authoritative source)
// ---------------------------------------------------------------------------

export async function fetchFundConfig(): Promise<FundConfig> {
  const tx = await readClient().get_fund();
  return unwrapContractResult(tx.result);
}

/** Per-asset accounting snapshots for every approved asset (never summed). */
export async function fetchStats(): Promise<AssetStats[]> {
  const tx = await readClient().get_stats();
  const list = unwrapContractResult(tx.result);
  return Array.isArray(list) ? list : [];
}

export async function fetchAssetStats(sac: string): Promise<AssetStats> {
  const tx = await readClient().get_asset_stats({ asset: sac });
  return unwrapContractResult(tx.result);
}

export async function fetchDisbursement(id: bigint): Promise<Disbursement> {
  const tx = await readClient().get_disbursement({ id });
  return unwrapContractResult(tx.result);
}

export async function fetchAllDisbursements(): Promise<Disbursement[]> {
  const out: Disbursement[] = [];
  for (let start = 1; start <= 500; start += 50) {
    const tx = await readClient().list_disbursements({
      start_id: BigInt(start),
      limit: 50,
    });
    const page = unwrapContractResult(tx.result);
    out.push(...page);
    // list_disbursements walks ids up to the current counter; a short page ends it.
    if (page.length < 50) break;
  }
  return out;
}

export async function fetchApprovals(requestId: bigint): Promise<string[]> {
  const tx = await readClient().get_approvals({ request_id: requestId });
  return unwrapContractResult(tx.result);
}

/** Whether one signer address has already recorded an approval for a request. */
export async function hasApproved(requestId: bigint, signer: string): Promise<boolean> {
  const tx = await readClient().has_approved({ request_id: requestId, signer });
  return Boolean(tx.result);
}

// ---------------------------------------------------------------------------
// Recipient pre-flight (Horizon, advisory only — the SAC transfer decides)
// ---------------------------------------------------------------------------

export interface RecipientAssetCheck {
  accountExists: boolean;
  hasTrustline: boolean;
  authorized: boolean | null;
  message: string;
}

interface HorizonBalance {
  asset_type: string;
  asset_code?: string;
  asset_issuer?: string;
  balance?: string;
  is_authorized?: boolean;
}

/**
 * Check whether a recipient account can receive the selected asset.
 * Advisory only: the contract's SAC transfer remains authoritative.
 */
export async function checkRecipientAsset(
  address: string,
  asset: AssetInfo,
): Promise<RecipientAssetCheck> {
  try {
    const res = await fetch(`${HORIZON_URL}/accounts/${address}`);
    if (res.status === 404) {
      return {
        accountExists: false,
        hasTrustline: false,
        authorized: null,
        message:
          "Recipient account does not exist on Testnet yet. Fund it first (the payment will fail otherwise).",
      };
    }
    if (!res.ok) {
      return {
        accountExists: false,
        hasTrustline: false,
        authorized: null,
        message: `Could not check the recipient account (Horizon HTTP ${res.status}).`,
      };
    }
    const json = (await res.json()) as { balances?: HorizonBalance[] };
    const line = (json.balances ?? []).find(
      (b) => b.asset_code === asset.code && b.asset_issuer === asset.issuer,
    );
    if (!line) {
      return {
        accountExists: true,
        hasTrustline: false,
        authorized: null,
        message: `Recipient has no ${asset.code} trustline. They must add a trustline for ${asset.code} (issuer ${asset.issuer.slice(0, 6)}…${asset.issuer.slice(-4)}) before the payout can succeed.`,
      };
    }
    if (line.is_authorized === false) {
      return {
        accountExists: true,
        hasTrustline: true,
        authorized: false,
        message: `Recipient's ${asset.code} trustline is not authorised by the issuer. The payout will fail until the issuer authorises it.`,
      };
    }
    return {
      accountExists: true,
      hasTrustline: true,
      authorized: true,
      message: `Recipient can receive ${asset.code}: trustline present${line.balance ? ` (balance ${line.balance})` : ""}.`,
    };
  } catch (err) {
    return {
      accountExists: false,
      hasTrustline: false,
      authorized: null,
      message: `Could not check the recipient account: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
