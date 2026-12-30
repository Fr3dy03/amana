// AMANA scripts — shared helpers.
// All AMANA scripts operate on the Stellar TESTNET only, with disposable keys.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Keypair, Networks } from "@stellar/stellar-sdk";
import { Client } from "@amana/contract-client";
import { basicNodeSigner } from "@stellar/stellar-sdk/contract";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const RPC_URL = process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const HORIZON_URL = process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const EXPLORER_BASE = "https://stellar.expert/explorer/testnet";

// Official Stellar Testnet USDC (Circle) — re-verified against the network
// before deployment by scripts/verify.mjs (SAC decimals()/symbol()/name()).
export const USDC_CODE = "USDC";
export const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

// Official Stellar Testnet EURC (Circle) — SAC derived via
// `stellar contract id asset --asset EURC:<issuer> --network testnet`.
export const EURC_CODE = "EURC";
export const EURC_ISSUER = "GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO";
export const EURC_SAC = "CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ";

/** 1 unit in base units for the approved assets (7 decimals, verified on-chain). */
export const ONE_USDC = 10_000_000n;
export const ONE_EURC = 10_000_000n;

/** Testnet-only issuer flags observed on Horizon (2026-12-29) for documentation. */
export const USDC_ISSUER_FLAGS = {
  authRequired: false,
  authRevocable: true,
  authImmutable: false,
  clawbackEnabled: false,
};
export const EURC_ISSUER_FLAGS = {
  authRequired: false,
  authRevocable: false,
  authImmutable: false,
  clawbackEnabled: false,
};

/**
 * Verified asset registry for the Testnet demo. Authorisation always uses the
 * SAC address (`sacAddress`); codes are display metadata only.
 */
export const ASSETS = [
  {
    assetId: "USDC",
    code: USDC_CODE,
    name: "USD Coin",
    issuer: USDC_ISSUER,
    sacAddress: USDC_SAC,
    network: "testnet",
    decimals: 7,
    fiatCurrency: "USD",
    enabled: true,
    explorerUrl: `${EXPLORER_BASE}/asset/USDC-${USDC_ISSUER}`,
    issuerRiskMetadata: {
      ...USDC_ISSUER_FLAGS,
      issuerControlled: true,
      note: "Issuer-controlled asset: the issuer can freeze/deauthorise a holder (auth revocable is enabled). Amana does not guarantee redeemability or a peg.",
    },
  },
  {
    assetId: "EURC",
    code: EURC_CODE,
    name: "Euro Coin",
    issuer: EURC_ISSUER,
    sacAddress: EURC_SAC,
    network: "testnet",
    decimals: 7,
    fiatCurrency: "EUR",
    enabled: true,
    explorerUrl: `${EXPLORER_BASE}/asset/EURC-${EURC_ISSUER}`,
    issuerRiskMetadata: {
      ...EURC_ISSUER_FLAGS,
      issuerControlled: true,
      note: "Issuer-controlled asset: the issuer sets account authorisation policy. Amana does not guarantee redeemability or a peg.",
    },
  },
];

export function assetBySac(sac) {
  return ASSETS.find((a) => a.sacAddress === sac) ?? null;
}

export function assetByCode(code) {
  return ASSETS.find((a) => a.code === code) ?? null;
}

export const WASM_PATH = join(
  ROOT,
  "contracts",
  "amana_fund",
  "target",
  "wasm32v1-none",
  "release",
  "amana_fund.wasm",
);
export const DEPLOYMENT_PATH = join(ROOT, "deployments", "testnet", "deployment.json");
export const DEMO_RUN_PATH = join(ROOT, "deployments", "testnet", "demo-run.json");
export const WALLET_RUN_PATH = join(ROOT, "deployments", "testnet", "wallet-run.json");
export const VERIFICATION_PATH = join(ROOT, "deployments", "testnet", "verification.json");

/** Format base units as a human string with BigInt math only. */
export function formatUnits(baseUnits, decimals = 7) {
  const v = BigInt(baseUnits);
  const unit = 10n ** BigInt(decimals);
  const negative = v < 0n;
  const abs = negative ? -v : v;
  const whole = abs / unit;
  const frac = (abs % unit).toString().padStart(decimals, "0").replace(/0+$/, "");
  const body = frac.length > 0 ? `${whole}.${frac}` : `${whole}`;
  return negative ? `-${body}` : body;
}

/** Parse a decimal string into base units (BigInt) for the given decimals. */
export function parseUnits(text, decimals = 7) {
  const trimmed = String(text).trim();
  const pattern = new RegExp(`^(\\d+)(?:\\.(\\d{1,${decimals}}))?$`);
  const m = pattern.exec(trimmed);
  if (!m) throw new Error(`Invalid amount for ${decimals} decimals: ${text}`);
  const unit = 10n ** BigInt(decimals);
  const whole = BigInt(m[1]);
  const frac = BigInt((m[2] ?? "").padEnd(decimals, "0"));
  return whole * unit + frac;
}

/** Format base units as a human USDC string using BigInt math only. */
export function formatUsdc(baseUnits) {
  return formatUnits(baseUnits, 7);
}

/** Parse a decimal USDC string ("250", "250.5") into base units (BigInt). */
export function parseUsdc(text) {
  return parseUnits(text, 7);
}

/** Resolve a disposable Testnet keypair from the Stellar CLI identity store. */
export function keypairFromCli(name) {
  const bin = process.platform === "win32" ? "stellar.exe" : "stellar";
  const secret = execFileSync(bin, ["keys", "secret", name], { encoding: "utf8" }).trim();
  if (!secret.startsWith("S")) throw new Error(`Could not read secret for identity '${name}'`);
  return Keypair.fromSecret(secret);
}

export function runStellarCli(args) {
  const bin = process.platform === "win32" ? "stellar.exe" : "stellar";
  return execFileSync(bin, args, { encoding: "utf8" });
}

export function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function readDeployment() {
  if (!existsSync(DEPLOYMENT_PATH)) {
    throw new Error(
      `deployment.json not found at ${DEPLOYMENT_PATH}. Run scripts/deploy-testnet.mjs first.`,
    );
  }
  return JSON.parse(readFileSync(DEPLOYMENT_PATH, "utf8"));
}

export function writeDeployment(obj) {
  mkdirSync(dirname(DEPLOYMENT_PATH), { recursive: true });
  writeFileSync(DEPLOYMENT_PATH, `${JSON.stringify(obj, null, 2)}\n`);
}

export function writeDemoRun(obj) {
  mkdirSync(dirname(DEMO_RUN_PATH), { recursive: true });
  writeFileSync(DEMO_RUN_PATH, `${JSON.stringify(obj, null, 2)}\n`);
}

export function explorerTx(hash) {
  return `${EXPLORER_BASE}/tx/${hash}`;
}

export function explorerContract(id) {
  return `${EXPLORER_BASE}/contract/${id}`;
}

/** Build a typed contract client bound to a local keypair (Node signer). */
export function makeClient(contractId, keypair) {
  return new Client({
    contractId,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: keypair.publicKey(),
    ...basicNodeSigner(keypair, NETWORK_PASSPHRASE),
  });
}

/** Unwrap a Rust Result<T, E> from a simulated view call. */
export function unwrapResult(tx) {
  const res = tx.result;
  if (res && typeof res.isOk === "function") {
    if (!res.isOk()) throw new Error(`Contract error: ${res.unwrapErr().message}`);
    return res.unwrap();
  }
  return res;
}

/** Extract the transaction hash from a SentTransaction. */
export function sentHash(sent) {
  const h = sent?.sendTransactionResponse?.hash ?? sent?.getTransactionResponse?.txHash;
  if (!h) throw new Error("Could not determine transaction hash from SentTransaction");
  return h;
}
