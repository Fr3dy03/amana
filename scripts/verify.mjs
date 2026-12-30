// AMANA — read-only multi-asset on-chain verification (no keys, no wallet).
//
// Re-reads the deployed contract state, checks the asset allowlist and token
// metadata, verifies the accounting invariants independently for each asset,
// lists disbursements + approvals, and re-fetches every recorded transaction
// hash from Stellar RPC to confirm SUCCESS status.
//
// Usage: node scripts/verify.mjs   (exits non-zero on any mismatch)

import { rpc, Account, TransactionBuilder, Operation, BASE_FEE, scValToNative, Address } from "@stellar/stellar-sdk";
import { Client } from "@amana/contract-client";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  RPC_URL,
  NETWORK_PASSPHRASE,
  ASSETS,
  USDC_SAC,
  EURC_SAC,
  ONE_USDC,
  readDeployment,
  DEMO_RUN_PATH,
  VERIFICATION_PATH,
  WALLET_RUN_PATH,
  formatUnits,
  explorerTx,
  explorerContract,
  assetBySac,
} from "./lib/common.mjs";

let failures = 0;
function check(label, cond, detail = "") {
  if (!cond) failures += 1;
  console.log(`  [${cond ? "PASS" : "FAIL"}] ${label}${detail ? ` — ${detail}` : ""}`);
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

/** Simulate a read-only contract call on any contract (used for SAC metadata). */
async function simulateView(server, source, contractId, fn, args = []) {
  const account = new Account(source, "0");
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.invokeContractFunction({ contract: contractId, function: fn, args }))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(`${fn} simulation error: ${sim.error}`);
  return scValToNative(sim.result.retval);
}

async function main() {
  const dep = readDeployment();
  const contractId = dep.contractId;
  const server = new rpc.Server(RPC_URL);
  const client = new Client({ contractId, rpcUrl: RPC_URL, networkPassphrase: NETWORK_PASSPHRASE });

  console.log("=== AMANA multi-asset on-chain verification ===");
  console.log(`Contract: ${contractId}`);
  console.log(`Explorer: ${explorerContract(contractId)}`);

  // 1) Fund configuration.
  const fund = await viewResult(client.get_fund());
  console.log("\n[fund]");
  check("fund_id present", typeof fund.fund_id === "string" && fund.fund_id.length > 0, fund.fund_id);
  check("admin matches deployment", fund.admin === dep.accounts.admin);
  check(
    "asset allowlist is exactly [USDC SAC, EURC SAC]",
    fund.assets.length === 2 && fund.assets.includes(USDC_SAC) && fund.assets.includes(EURC_SAC),
    fund.assets.join(", "),
  );
  const expectedSignatories =
    Array.isArray(dep.accounts?.signatories) && dep.accounts.signatories.length > 0
      ? dep.accounts.signatories
      : [dep.accounts.signatory1, dep.accounts.signatory2, dep.accounts.signatory3].filter(Boolean);
  check(
    "signatories match deployment",
    fund.signatories.length === expectedSignatories.length &&
      expectedSignatories.every((s) => fund.signatories.includes(s)),
  );
  check(
    "threshold matches deployment policy",
    fund.threshold === (dep.policy?.threshold ?? 2) &&
      fund.signatories.length === (dep.policy?.signatories ?? expectedSignatories.length),
    `${fund.threshold} of ${fund.signatories.length}`,
  );

  // 2) Verified asset metadata (SAC on-chain reads).
  console.log("\n[assets]");
  for (const asset of ASSETS) {
    const symbol = await simulateView(server, dep.accounts.admin, asset.sacAddress, "symbol");
    const decimals = await simulateView(server, dep.accounts.admin, asset.sacAddress, "decimals");
    const name = await simulateView(server, dep.accounts.admin, asset.sacAddress, "name");
    check(`${asset.code} SAC symbol == ${asset.code}`, symbol === asset.code, String(symbol));
    check(`${asset.code} SAC decimals == ${asset.decimals}`, decimals === asset.decimals, String(decimals));
    check(
      `${asset.code} SAC name contains issuer`,
      typeof name === "string" && name.includes(asset.issuer),
      String(name),
    );
    check(
      `${asset.code} is registered in deployment.assets with matching SAC`,
      (dep.assets ?? []).some((a) => a.sacAddress === asset.sacAddress && a.decimals === asset.decimals),
    );
    console.log(`      ${asset.code}: issuer ${asset.issuer} · SAC ${asset.sacAddress}`);
  }

  // 3) Per-asset accounting invariants vs live SAC balances.
  const stats = await viewResult(client.get_stats());
  console.log("\n[accounting]");
  check("get_stats returns one entry per approved asset", stats.length === 2, `${stats.length} entries`);

  // Load all disbursement records once.
  const all = [];
  let started = 1;
  for (;;) {
    const page = await viewResult(client.list_disbursements({ start_id: BigInt(started), limit: 50 }));
    if (page.length === 0) break;
    all.push(...page);
    // list_disbursements walks ids up to the counter; stop when a page is short.
    if (page.length < 50) break;
    started += page.length;
  }
  console.log(`\n[disbursements] ${all.length} on-chain record(s)`);

  for (const asset of ASSETS) {
    const st = stats.find((s) => s.asset === asset.sacAddress);
    if (!st) {
      check(`${asset.code} has an accounting entry`, false);
      continue;
    }
    const sacBalance = await simulateView(
      server,
      dep.accounts.admin,
      asset.sacAddress,
      "balance",
      [new Address(contractId).toScVal()],
    );
    console.log(
      `  ${asset.code}: balance ${formatUnits(st.token_balance, 7)} · reserved ${formatUnits(st.reserved, 7)} · available ${formatUnits(st.available, 7)} · deposited ${formatUnits(st.total_deposited, 7)} · paid ${formatUnits(st.total_paid, 7)}`,
    );
    check(`${asset.code} live balance == SAC balance(contract)`, BigInt(sacBalance) === BigInt(st.token_balance));
    check(`${asset.code} available == balance - reserved`, st.available === st.token_balance - st.reserved);
    check(`${asset.code} balance >= reserved`, st.token_balance >= st.reserved);
    check(`${asset.code} reserved >= 0 and paid >= 0`, st.reserved >= 0n && st.total_paid >= 0n);

    const records = all.filter((d) => d.asset === asset.sacAddress);
    let pendingSum = 0n;
    let paidSum = 0n;
    let pending = 0;
    let paid = 0;
    for (const d of records) {
      const approvers = await viewResult(client.get_approvals({ request_id: d.id }));
      const statusName = ["Pending", "Paid", "Cancelled"][d.status] ?? `?(${d.status})`;
      console.log(
        `    #${d.id} ${statusName} — ${formatUnits(d.amount, 7)} ${asset.code} — cat=${d.category} — approvals ${approvers.length}/${fund.threshold} — ref=${d.resolution_ref}`,
      );
      if (d.status === 0) {
        pending += 1;
        pendingSum += d.amount;
      } else if (d.status === 1) {
        paid += 1;
        paidSum += d.amount;
      }
    }
    check(
      `${asset.code} reserved == sum of pending amounts`,
      pendingSum === st.reserved,
      `${formatUnits(pendingSum, 7)} vs ${formatUnits(st.reserved, 7)}`,
    );
    check(
      `${asset.code} total_paid == sum of paid amounts`,
      paidSum === st.total_paid,
      `${formatUnits(paidSum, 7)} vs ${formatUnits(st.total_paid, 7)}`,
    );
    check(`${asset.code} pending/paid counters match records`, pending === st.pending_count && paid === st.paid_count);
    const unattributed = st.token_balance - (st.total_deposited - st.total_paid);
    if (unattributed !== 0n) {
      console.log(`    note: unattributed ${asset.code} balance = ${formatUnits(unattributed, 7)} (direct transfer outside deposit())`);
    }
  }
  check("no disbursement uses an unapproved asset", all.every((d) => assetBySac(d.asset) !== null));

  // 4) Re-fetch every recorded tx hash from RPC.
  const hashes = new Map();
  const addHash = (label, hash) => {
    if (typeof hash === "string" && /^[0-9a-f]{64}$/.test(hash)) hashes.set(hash, label);
  };
  addHash("upload-wasm", dep.uploadWasmTxHash);
  addHash("deploy-contract", dep.deployTxHash);
  addHash("initialize", dep.initializeTxHash);
  const demo = dep.demo ?? {};
  addHash("demo:swap", demo.swapTxHash);
  addHash("demo:eurc-swap", demo.eurcSwap?.txHash);
  for (const [role, map] of Object.entries(demo.trustlines ?? {})) {
    for (const [code, hash] of Object.entries(map ?? {})) {
      addHash(`trustline:${role}:${code}`, hash);
    }
  }
  for (const [code, rec] of Object.entries(demo.deposits ?? {})) {
    addHash(`deposit:${code}`, rec?.txHash);
  }
  for (const [i, rec] of (demo.depositHistory ?? []).entries()) {
    addHash(`deposit-history:${i}:${rec?.code ?? "?"}`, rec?.txHash);
  }
  for (const s of demo.eurcSweeps ?? []) addHash(`eurc-sweep:${s.index}`, s.txHash);
  for (const [k, v] of Object.entries(demo.eurcPilot?.txHashes ?? {})) {
    addHash(`eurc-pilot:${k}`, v);
  }
  addHash("request4:create", demo.uiExercise?.createTxHash);
  addHash("request4:cancel", demo.uiExercise?.cancelTxHash);
  if (existsSync(WALLET_RUN_PATH)) {
    const walletRun = JSON.parse(readFileSync(WALLET_RUN_PATH, "utf8"));
    addHash("wallet-run:upload-wasm", walletRun.uploadTxHash);
    addHash("wallet-run:deploy", walletRun.deployTxHash);
    addHash("wallet-run:initialize", walletRun.initializeTxHash);
    addHash("wallet-run:deposit", walletRun.deposit?.txHash);
    for (const r of walletRun.requests ?? []) {
      for (const [k, v] of Object.entries(r.txHashes ?? {})) {
        addHash(`wallet-run:request-${r.id}:${k}`, v);
      }
    }
  }
  if (existsSync(DEMO_RUN_PATH)) {
    const run = JSON.parse(readFileSync(DEMO_RUN_PATH, "utf8"));
    for (const [name, sc] of Object.entries(run.scenarios ?? {})) {
      for (const [k, v] of Object.entries(sc.txHashes ?? {})) addHash(`${name}:${k}`, v);
    }
  }
  console.log(`\n[transactions] re-checking ${hashes.size} recorded hash(es) via RPC`);
  const verifiedTxs = [];
  for (const [hash, label] of hashes) {
    const tx = await server.getTransaction(hash);
    const ok = tx.status === "SUCCESS";
    check(`${label} ${hash.slice(0, 10)}… → ${tx.status}`, ok, ok ? `ledger ${tx.ledger}` : "");
    if (ok) {
      console.log(`      ${explorerTx(hash)}`);
      verifiedTxs.push({ label, hash, ledger: tx.ledger, explorer_url: explorerTx(hash) });
    }
  }

  // 5) Demo scenario expectations (when recorded).
  if (existsSync(DEMO_RUN_PATH)) {
    const run = JSON.parse(readFileSync(DEMO_RUN_PATH, "utf8"));
    console.log("\n[demo scenarios]");
    for (const [name, sc] of Object.entries(run.scenarios ?? {})) {
      console.log(`  ${name}: ${sc.status ?? "unknown"}${sc.reason ? ` — ${sc.reason}` : ""}`);
    }
    const usdcRec = run.scenarios?.usdc;
    if (usdcRec?.status === "completed") {
      const usdcStat = stats.find((s) => s.asset === USDC_SAC);
      check(
        "USDC scenario: contract USDC == recorded post-payment balance",
        formatUnits(usdcStat.token_balance, 7) === usdcRec.balances.contractAfter,
        `${formatUnits(usdcStat.token_balance, 7)} vs ${usdcRec.balances.contractAfter}`,
      );
    }
    const eurcRec = run.scenarios?.eurc;
    if (eurcRec?.status === "completed") {
      const eurcStat = stats.find((s) => s.asset === EURC_SAC);
      check(
        "EURC scenario: contract EURC == recorded post-payment balance",
        formatUnits(eurcStat.token_balance, 7) === eurcRec.balances.contractAfter,
        `${formatUnits(eurcStat.token_balance, 7)} vs ${eurcRec.balances.contractAfter}`,
      );
    }
  }

  // 6) Machine-readable evidence file (written only when every check passed).
  if (failures === 0) {
    const artifact = {
      network: dep.network,
      generatedAt: new Date().toISOString(),
      contractId,
      source: "deployments/testnet/deployment.json, demo-run.json and live RPC re-checks",
      transactions: verifiedTxs,
    };
    mkdirSync(dirname(VERIFICATION_PATH), { recursive: true });
    writeFileSync(VERIFICATION_PATH, `${JSON.stringify(artifact, null, 2)}\n`);
    console.log(
      `\n[evidence] wrote ${verifiedTxs.length} verified transactions to deployments/testnet/verification.json`,
    );
  }

  console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error("\nVERIFY FAILED:", err?.message ?? err);
  process.exit(1);
});
