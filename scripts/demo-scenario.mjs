// AMANA — scripted multi-asset "Maji Bora" demonstration scenario on Testnet.
//
// Scenario A (USDC):  create 200 USDC request, approve s1, execution REFUSED
//                     below threshold, approve s2, execute, verify balances.
// Scenario B (EURC):  create 5 EURC request, approve s1, approve s2, execute,
//                     verify balances. (EURC comes from a Circle Testnet faucet
//                     claim swept to the admin; scaled from 150 EURC because the
//                     faucet dispenses 20 EURC per claim. Each asset is accounted
//                     for separately.)
// Scenario C (cross-asset protection): an EURC request above available EURC is
//                     rejected even though USDC is available; USDC stays intact.
//
// Usage: node scripts/demo-scenario.mjs   (writes deployments/testnet/demo-run.json)
// Flags: --eurc-only | --usdc-only | --cross-only (re-run just Scenario C,
//        keeping the recorded USDC/EURC scenarios intact)

import { existsSync, readFileSync } from "node:fs";
import { Horizon } from "@stellar/stellar-sdk";
import { Category } from "@amana/contract-client";
import {
  HORIZON_URL,
  USDC_CODE,
  USDC_ISSUER,
  USDC_SAC,
  EURC_CODE,
  EURC_ISSUER,
  EURC_SAC,
  ONE_USDC,
  ONE_EURC,
  keypairFromCli,
  readDeployment,
  writeDemoRun,
  DEMO_RUN_PATH,
  makeClient,
  unwrapResult,
  sentHash,
  formatUnits,
  parseUnits,
  explorerTx,
} from "./lib/common.mjs";

const USDC_AMOUNT = 200n * ONE_USDC;
const EURC_AMOUNT = 5n * ONE_EURC; // 5 EURC payout (scaled from 150: the Circle faucet dispenses 20 EURC per claim)

function balanceOf(account, code, issuer) {
  const line = account.balances.find(
    (b) => b.asset_type !== "native" && b.asset_code === code && b.asset_issuer === issuer,
  );
  return line ? parseUnits(line.balance, 7) : 0n;
}

function expectRefusal(err, codeName, codeNumber) {
  const msg = String(err?.message ?? err);
  if (msg.includes(codeName) || msg.includes(`#${codeNumber}`)) return codeName;
  return null;
}

/** Retry helpers for transient Soroban RPC throttling ("preflight queue full"). */
const TRANSIENT_RPC = /preflight queue full|rate limit|too many requests|429|timed? ?out|ECONNRESET/i;
async function withTransientRetry(fn, tries = 5, delayMs = 3000) {
  let lastErr;
  for (let i = 0; i < tries; i += 1) {
    try {
      return await fn();
    } catch (err) {
      const msg = String(err?.message ?? err);
      if (!TRANSIENT_RPC.test(msg)) throw err;
      lastErr = err;
      console.log(`[rpc] transient error (${msg}) — retry ${i + 1}/${tries - 1}`);
      await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw lastErr;
}

async function approve(cClient, signer, requestId) {
  const tx = await cClient.approve_disbursement({ signer: signer.publicKey(), request_id: requestId });
  const sent = await tx.signAndSend();
  return { hash: sentHash(sent), approvals: sent.result.unwrap() };
}

/**
 * Scenario C — cross-asset protection: an EURC request one EURC above the
 * fund's available EURC must be refused (InsufficientAvailable) even while
 * USDC sits in the contract. Read-only on failure: no state changes.
 */
async function crossAssetCheck(cAdmin, admin, recipient, run) {
  const usdcStatsC = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
  const eurcStatsC = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
  const overAmount = eurcStatsC.available + ONE_EURC; // 1 EURC above EURC available
  console.log(
    `[C] Scenario C — cross-asset protection: request ${formatUnits(overAmount, 7)} EURC with EURC available ${formatUnits(eurcStatsC.available, 7)} and USDC available ${formatUnits(usdcStatsC.available, 7)}`,
  );
  let refusedC = null;
  try {
    const badCreate = await cAdmin.create_disbursement({
      creator: admin.publicKey(),
      asset: EURC_SAC,
      recipient: recipient.publicKey(),
      amount: overAmount,
      category: Category.Health,
      purpose: "Cross-asset protection check",
      resolution_ref: "MBCF-RES-003",
    });
    await badCreate.signAndSend();
  } catch (err) {
    refusedC = expectRefusal(err, "InsufficientAvailable", 8);
    if (!refusedC) throw new Error(`Unexpected cross-asset error: ${String(err?.message ?? err)}`);
  }
  if (!refusedC) throw new Error("Cross-asset overcommit was NOT refused");
  const usdcAfter = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
  const eurcAfter = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
  if (
    usdcAfter.token_balance !== usdcStatsC.token_balance ||
    eurcAfter.token_balance !== eurcStatsC.token_balance
  ) {
    throw new Error("Balances changed after refused cross-asset request");
  }
  console.log(`[C] Refused by the contract: ${refusedC}. USDC cannot satisfy an EURC liability.`);
  run.scenarios.crossAsset = {
    status: "completed",
    refused: refusedC,
    attemptedAsset: EURC_SAC,
    attemptedAmount: formatUnits(overAmount, 7),
    eurcAvailable: formatUnits(eurcStatsC.available, 7),
    usdcAvailable: formatUnits(usdcStatsC.available, 7),
    balancesUnchanged: true,
  };
}

async function main() {
  const flags = process.argv.slice(2);
  const deployment = readDeployment();
  const contractId = deployment.contractId;
  const horizon = new Horizon.Server(HORIZON_URL);

  const admin = keypairFromCli("amana-admin");
  const s1 = keypairFromCli("amana-s1");
  const s2 = keypairFromCli("amana-s2");
  const recipient = keypairFromCli("amana-recipient");

  const cAdmin = makeClient(contractId, admin);
  const cS1 = makeClient(contractId, s1);
  const cS2 = makeClient(contractId, s2);

  const run = {
    startedAt: new Date().toISOString(),
    contractId,
    fundId: deployment.fundId,
    scenarios: {},
    requests: [],
  };
  // Partial re-runs (--eurc-only / --cross-only) keep the previously recorded
  // scenarios so the run file still describes the whole demo.
  if ((flags.includes("--eurc-only") || flags.includes("--cross-only")) && existsSync(DEMO_RUN_PATH)) {
    const prior = JSON.parse(readFileSync(DEMO_RUN_PATH, "utf8"));
    run.startedAt = prior.startedAt ?? run.startedAt;
    if (prior?.scenarios?.usdc?.status === "completed") {
      run.scenarios.usdc = prior.scenarios.usdc;
      run.requests.push(...(prior.requests ?? []).filter((r) => r.scenario === "usdc"));
    }
    if (flags.includes("--cross-only") && prior?.scenarios?.eurc?.status === "completed") {
      run.scenarios.eurc = prior.scenarios.eurc;
      run.requests.push(...(prior.requests ?? []).filter((r) => r.scenario === "eurc"));
    }
  }

  const usdcBefore = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
  const eurcBefore = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
  console.log(`[state] Fund USDC: ${formatUnits(usdcBefore.token_balance, 7)} | EURC: ${formatUnits(eurcBefore.token_balance, 7)}`);

  // -------------------------------------------------------------------------
  // Scenario A — USDC payment (200 USDC)
  // -------------------------------------------------------------------------
  if (!flags.includes("--eurc-only") && !flags.includes("--cross-only")) {
    const beforeRecipientUsdc = balanceOf(
      await horizon.loadAccount(recipient.publicKey()),
      USDC_CODE,
      USDC_ISSUER,
    );
    console.log("[A] Scenario A — USDC borehole repair request (200 USDC)");
    const createTx = await cAdmin.create_disbursement({
      creator: admin.publicKey(),
      asset: USDC_SAC,
      recipient: recipient.publicKey(),
      amount: USDC_AMOUNT,
      category: Category.Water,
      purpose: "Borehole Pump Repair",
      resolution_ref: "MBCF-RES-001",
    });
    const sentCreate = await createTx.signAndSend();
    const createHash = sentHash(sentCreate);
    const usdcRequestId = sentCreate.result.unwrap();
    console.log(`[A/1 create] Request #${usdcRequestId} — ${explorerTx(createHash)}`);

    const ap1 = await approve(cS1, s1, usdcRequestId);
    console.log(`[A/2 approve s1] ${ap1.approvals} of 2 — ${explorerTx(ap1.hash)}`);

    let refusedA = null;
    try {
      const badTx = await cS1.execute_disbursement({ request_id: usdcRequestId });
      await badTx.signAndSend();
    } catch (err) {
      refusedA = expectRefusal(err, "ThresholdNotMet", 13);
      if (!refusedA) throw new Error(`Unexpected execution error: ${String(err?.message ?? err)}`);
    }
    if (!refusedA) throw new Error("USDC under-threshold execution was NOT refused");
    console.log("[A/3 execute attempt] Refused by the contract: ThresholdNotMet");
    const midway = unwrapResult(await cAdmin.get_disbursement({ id: usdcRequestId }));
    if (midway.status !== 0) throw new Error("USDC request status changed after refused execution");

    const ap2 = await approve(cS2, s2, usdcRequestId);
    console.log(`[A/4 approve s2] ${ap2.approvals} of 2 — ${explorerTx(ap2.hash)}`);

    const runTx = await cAdmin.execute_disbursement({ request_id: usdcRequestId });
    const sentRun = await runTx.signAndSend();
    const runHash = sentHash(sentRun);
    const paid = sentRun.result.unwrap();
    console.log(`[A/5 execute] Paid — ${explorerTx(runHash)}`);

    const usdcAfter = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
    const eurcAfter = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
    const afterRecipientUsdc = balanceOf(
      await horizon.loadAccount(recipient.publicKey()),
      USDC_CODE,
      USDC_ISSUER,
    );
    if (usdcAfter.token_balance !== usdcBefore.token_balance - USDC_AMOUNT) {
      throw new Error("USDC contract balance mismatch after payout");
    }
    if (eurcAfter.token_balance !== eurcBefore.token_balance) {
      throw new Error("EURC balance changed during a USDC payout");
    }
    if (afterRecipientUsdc - beforeRecipientUsdc !== USDC_AMOUNT) {
      throw new Error("Recipient did not receive exactly 200 USDC");
    }
    if (paid.status !== 1) throw new Error("USDC request is not Paid");
    console.log(
      `[A/6 verify] Contract USDC ${formatUnits(usdcAfter.token_balance, 7)} | recipient got ${formatUnits(afterRecipientUsdc - beforeRecipientUsdc, 7)} USDC | EURC unchanged`,
    );
    run.scenarios.usdc = {
      status: "completed",
      asset: USDC_SAC,
      requestId: Number(usdcRequestId),
      amount: formatUnits(USDC_AMOUNT, 7),
      amountBaseUnits: USDC_AMOUNT.toString(),
      refusedExecution: refusedA,
      txHashes: { create: createHash, approve1: ap1.hash, approve2: ap2.hash, execute: runHash },
      balances: {
        contractBefore: formatUnits(usdcBefore.token_balance, 7),
        contractAfter: formatUnits(usdcAfter.token_balance, 7),
        recipientBefore: formatUnits(beforeRecipientUsdc, 7),
        recipientAfter: formatUnits(afterRecipientUsdc, 7),
      },
    };
    run.requests.push({ id: Number(usdcRequestId), asset: USDC_CODE, scenario: "usdc" });
  }

  // -------------------------------------------------------------------------
  // Scenario B — EURC payment (5 EURC, main equipment tranche)
  // -------------------------------------------------------------------------
  if (!flags.includes("--usdc-only") && !flags.includes("--cross-only")) {
    const eurcNow = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
    const eurcAvailable = eurcNow.available;
    if (eurcAvailable < EURC_AMOUNT) {
      console.log(
        `[B] BLOCKED: fund EURC available ${formatUnits(eurcAvailable, 7)} < ${formatUnits(EURC_AMOUNT, 7)} EURC — faucet EURC not yet deposited. Skipping EURC scenarios.`,
      );
      run.scenarios.eurc = { status: "blocked", reason: "EURC not funded on Testnet yet" };
    } else {
      const beforeRecipientEurc = balanceOf(
        await horizon.loadAccount(recipient.publicKey()),
        EURC_CODE,
        EURC_ISSUER,
      );
      console.log(`[B] Scenario B — EURC community equipment request (${formatUnits(EURC_AMOUNT, 7)} EURC)`);
      const createTx = await cAdmin.create_disbursement({
        creator: admin.publicKey(),
        asset: EURC_SAC,
        recipient: recipient.publicKey(),
        amount: EURC_AMOUNT,
        category: Category.Enterprise,
        purpose: "Community Equipment",
        resolution_ref: "MBCF-RES-004",
      });
      const sentCreate = await createTx.signAndSend();
      const createHash = sentHash(sentCreate);
      const eurcRequestId = sentCreate.result.unwrap();
      console.log(`[B/1 create] Request #${eurcRequestId} — ${explorerTx(createHash)}`);

      const ap1 = await approve(cS1, s1, eurcRequestId);
      console.log(`[B/2 approve s1] ${ap1.approvals} of 2 — ${explorerTx(ap1.hash)}`);
      const ap2 = await approve(cS2, s2, eurcRequestId);
      console.log(`[B/3 approve s2] ${ap2.approvals} of 2 — ${explorerTx(ap2.hash)}`);

      const runTx = await cAdmin.execute_disbursement({ request_id: eurcRequestId });
      const sentRun = await runTx.signAndSend();
      const runHash = sentHash(sentRun);
      const paid = sentRun.result.unwrap();
      console.log(`[B/4 execute] Paid — ${explorerTx(runHash)}`);

      const usdcBeforeB = usdcBefore.token_balance;
      const usdcAfterB = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
      const eurcAfterB = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
      const afterRecipientEurc = balanceOf(
        await horizon.loadAccount(recipient.publicKey()),
        EURC_CODE,
        EURC_ISSUER,
      );
      if (eurcAfterB.token_balance !== eurcNow.token_balance - EURC_AMOUNT) {
        throw new Error("EURC contract balance mismatch after payout");
      }
      if (usdcAfterB.token_balance !== usdcBeforeB) {
        throw new Error("USDC balance changed during an EURC payout");
      }
      if (afterRecipientEurc - beforeRecipientEurc !== EURC_AMOUNT) {
        throw new Error(`Recipient did not receive exactly ${formatUnits(EURC_AMOUNT, 7)} EURC`);
      }
      if (paid.status !== 1) throw new Error("EURC request is not Paid");
      console.log(
        `[B/5 verify] Contract EURC ${formatUnits(eurcAfterB.token_balance, 7)} | recipient got ${formatUnits(afterRecipientEurc - beforeRecipientEurc, 7)} EURC | USDC unchanged`,
      );
      run.scenarios.eurc = {
        status: "completed",
        asset: EURC_SAC,
        requestId: Number(eurcRequestId),
        amount: formatUnits(EURC_AMOUNT, 7),
        amountBaseUnits: EURC_AMOUNT.toString(),
        txHashes: { create: createHash, approve1: ap1.hash, approve2: ap2.hash, execute: runHash },
        balances: {
          contractBefore: formatUnits(eurcNow.token_balance, 7),
          contractAfter: formatUnits(eurcAfterB.token_balance, 7),
          recipientBefore: formatUnits(beforeRecipientEurc, 7),
          recipientAfter: formatUnits(afterRecipientEurc, 7),
        },
      };
      run.requests.push({ id: Number(eurcRequestId), asset: EURC_CODE, scenario: "eurc" });
    }
  }

  // ---------------------------------------------------------------------------
  // Scenario C — cross-asset protection: an EURC request above available EURC
  // must fail even though USDC is available; USDC stays intact. Runs after a
  // completed EURC scenario, or on its own with --cross-only.
  // ---------------------------------------------------------------------------
  const wantsCross =
    !flags.includes("--usdc-only") &&
    (flags.includes("--cross-only") || run.scenarios.eurc?.status === "completed");
  if (wantsCross) {
    await withTransientRetry(() => crossAssetCheck(cAdmin, admin, recipient, run));
  }

  const usdcFinal = unwrapResult(await cAdmin.get_asset_stats({ asset: USDC_SAC }));
  const eurcFinal = unwrapResult(await cAdmin.get_asset_stats({ asset: EURC_SAC }));
  run.finishedAt = new Date().toISOString();
  run.summary = {
    usdc: {
      contractBalance: formatUnits(usdcFinal.token_balance, 7),
      reserved: formatUnits(usdcFinal.reserved, 7),
      available: formatUnits(usdcFinal.available, 7),
      paid: formatUnits(usdcFinal.total_paid, 7),
    },
    eurc: {
      contractBalance: formatUnits(eurcFinal.token_balance, 7),
      reserved: formatUnits(eurcFinal.reserved, 7),
      available: formatUnits(eurcFinal.available, 7),
      paid: formatUnits(eurcFinal.total_paid, 7),
    },
    txHashes: {
      ...(run.scenarios.usdc?.txHashes ?? {}),
      ...(run.scenarios.eurc?.txHashes
        ? Object.fromEntries(Object.entries(run.scenarios.eurc.txHashes).map(([k, v]) => [`eurc_${k}`, v]))
        : {}),
    },
  };
  writeDemoRun(run);
  console.log("\n=== DEMO SCENARIO COMPLETE ===");
  console.log(`USDC: ${run.summary.usdc.contractBalance} | EURC: ${run.summary.eurc.contractBalance}`);
}

main().catch((err) => {
  console.error("\nSCENARIO FAILED:", err?.message ?? err);
  if (err?.response) console.error(JSON.stringify(err.response?.data ?? err.response, null, 2));
  process.exit(1);
});
