// AMANA — read-only on-chain verification (no keys, no wallet required).
//
// Re-reads the deployed contract state, checks the accounting invariants,
// lists disbursements + approvals, and re-fetches every recorded transaction
// hash from Stellar RPC to confirm SUCCESS status.
//
// Usage: node scripts/verify.mjs   (exits non-zero on any mismatch)

import { rpc } from "@stellar/stellar-sdk";
import { Client } from "@amana/contract-client";
import {
  RPC_URL,
  NETWORK_PASSPHRASE,
  USDC_SAC,
  USDC_CODE,
  USDC_ISSUER,
  ONE_USDC,
  readDeployment,
  DEMO_RUN_PATH,
  formatUsdc,
  explorerTx,
  explorerContract,
} from "./lib/common.mjs";
import { existsSync, readFileSync } from "node:fs";

const status = (ok) => (ok ? "PASS" : "FAIL");
let failures = 0;
function check(label, cond, detail = "") {
  if (!cond) failures += 1;
  console.log(`  [${status(cond)}] ${label}${detail ? ` — ${detail}` : ""}`);
}

async function viewResult(promise) {
  const tx = await promise;
  const res = tx.result;
  if (res && typeof res.isOk === "function") {
    if (!res.isOk()) throw new Error(`contract error: ${res.unwrapErr().message}`);
    return res.unwrap();
  }
  return res;
}

async function main() {
  const dep = readDeployment();
  const contractId = dep.contractId;
  const server = new rpc.Server(RPC_URL);
  const client = new Client({
    contractId,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  console.log("=== AMANA on-chain verification ===");
  console.log(`Contract: ${contractId}`);
  console.log(`Explorer: ${explorerContract(contractId)}`);

  // 1) Fund configuration.
  const fund = await viewResult(client.get_fund());
  console.log("\n[fund]");
  check("fund_id present", typeof fund.fund_id === "string" && fund.fund_id.length > 0, fund.fund_id);
  check("admin matches deployment", fund.admin === dep.accounts.admin);
  check("token is official Testnet USDC SAC", fund.token === USDC_SAC, fund.token);
  check("signatories match deployment", fund.signatories.length === 3 &&
    fund.signatories.includes(dep.accounts.signatory1) &&
    fund.signatories.includes(dep.accounts.signatory2) &&
    fund.signatories.includes(dep.accounts.signatory3));
  check("threshold is 2-of-3", fund.threshold === 2 && fund.signatories.length === 3);
  console.log(`  Token: ${USDC_CODE} (issuer ${USDC_ISSUER})`);

  // 2) Live stats vs token contract balance.
  const stats = await viewResult(client.get_stats());
  console.log("\n[accounting]");
  console.log(`  Token balance: ${formatUsdc(stats.token_balance)} USDC`);
  console.log(`  Reserved: ${formatUsdc(stats.reserved)} USDC | Available: ${formatUsdc(stats.available)} USDC`);
  console.log(`  Total deposited: ${formatUsdc(stats.total_deposited)} | Total paid: ${formatUsdc(stats.total_paid)}`);
  check("available == balance - reserved", stats.available === stats.token_balance - stats.reserved);
  check("balance >= reserved", stats.token_balance >= stats.reserved);

  // 3) Disbursement records and accounting reconciliation.
  const count = Number(stats.disbursement_count);
  const all = [];
  for (let start = 1; start <= count; start += 50) {
    const page = await viewResult(client.list_disbursements({ start_id: BigInt(start), limit: 50 }));
    all.push(...page);
  }
  console.log(`\n[disbursements] ${all.length} on-chain record(s)`);
  let pendingSum = 0n;
  let paidSum = 0n;
  let pending = 0;
  let paid = 0;
  for (const d of all) {
    const approvers = await viewResult(client.get_approvals({ request_id: d.id }));
    const st = ["Pending", "Paid", "Cancelled"][d.status] ?? `?(${d.status})`;
    console.log(
      `  #${d.id} ${st} — ${formatUsdc(d.amount)} USDC — cat=${d.category} — approvals ${approvers.length}/${fund.threshold} — ref=${d.resolution_ref}`,
    );
    console.log(`      recipient ${d.recipient}`);
    if (d.status === 0) {
      pending += 1;
      pendingSum += d.amount;
    } else if (d.status === 1) {
      paid += 1;
      paidSum += d.amount;
    }
  }
  check("reserved == sum of pending amounts", pendingSum === stats.reserved, `${formatUsdc(pendingSum)} vs ${formatUsdc(stats.reserved)}`);
  check("total_paid == sum of paid amounts", paidSum === stats.total_paid, `${formatUsdc(paidSum)} vs ${formatUsdc(stats.total_paid)}`);
  check("pending/paid counters match records", pending === stats.pending_count && paid === stats.paid_count);

  // 4) Re-fetch every recorded tx hash from RPC.
  const hashes = new Map();
  const addHash = (label, hash) => {
    if (hash) hashes.set(hash, label);
  };
  addHash("upload-wasm", dep.uploadWasmTxHash);
  addHash("deploy-contract", dep.deployTxHash);
  addHash("initialize", dep.initializeTxHash);
  for (const [k, v] of Object.entries(dep.demo ?? {})) {
    if (k.endsWith("TxHash") && typeof v === "string") addHash(`demo:${k}`, v);
  }
  if (existsSync(DEMO_RUN_PATH)) {
    const run = JSON.parse(readFileSync(DEMO_RUN_PATH, "utf8"));
    for (const [k, v] of Object.entries(run.summary?.txHashes ?? {})) addHash(`scenario:${k}`, v);
  }
  console.log(`\n[transactions] re-checking ${hashes.size} recorded hash(es) via RPC`);
  for (const [hash, label] of hashes) {
    const tx = await server.getTransaction(hash);
    const ok = tx.status === "SUCCESS";
    check(`${label} ${hash.slice(0, 10)}… → ${tx.status}`, ok, ok ? `ledger ${tx.ledger}` : "");
    if (ok) console.log(`      ${explorerTx(hash)}`);
  }

  console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error("\nVERIFY FAILED:", err?.message ?? err);
  process.exit(1);
});
