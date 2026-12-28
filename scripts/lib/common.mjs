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
// before deployment by scripts/verify.mjs (SAC decimals()/symbol()).
export const USDC_CODE = "USDC";
export const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const USDC_SAC = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

/** 1 USDC in base units (7 decimals, i128-safe BigInt). */
export const ONE_USDC = 10_000_000n;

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

/** Format base units as a human USDC string using BigInt math only. */
export function formatUsdc(baseUnits) {
  const v = BigInt(baseUnits);
  const negative = v < 0n;
  const abs = negative ? -v : v;
  const whole = abs / ONE_USDC;
  const frac = (abs % ONE_USDC).toString().padStart(7, "0").replace(/0+$/, "");
  const body = frac.length > 0 ? `${whole}.${frac}` : `${whole}`;
  return negative ? `-${body}` : body;
}

/** Parse a decimal USDC string ("250", "250.5") into base units (BigInt). */
export function parseUsdc(text) {
  const trimmed = String(text).trim();
  const m = /^(\d+)(?:\.(\d{1,7}))?$/.exec(trimmed);
  if (!m) throw new Error(`Invalid USDC amount: ${text}`);
  const whole = BigInt(m[1]);
  const frac = BigInt((m[2] ?? "").padEnd(7, "0"));
  return whole * ONE_USDC + frac;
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
