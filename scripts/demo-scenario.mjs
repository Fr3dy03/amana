// AMANA — scripted "Maji Bora" demonstration scenario.
// 1. Admin creates 250 USDC request (Borehole Pump Repair, MBCF-RES-001).
// 2. Signatory 1 approves.  3. Execution REFUSED (1 of 2 approvals).
// 4. Signatory 2 approves.  5. Payment executes.  6. Balances verified.
// Usage: node scripts/demo-scenario.mjs (writes deployments/testnet/demo-run.json)

import { Horizon } from "@stellar/stellar-sdk";
import { Category } from "@amana/contract-client";
import {
  HORIZON_URL,
  USDC_CODE,
  USDC_ISSUER,
  ONE_USDC,
  keypairFromCli,
  readDeployment,
  writeDemoRun,
  makeClient,
  unwrapResult,
  sentHash,
  formatUsdc,
  parseUsdc,
  explorerTx,
} from "./lib/common.mjs";

const AMOUNT = 250n * ONE_USDC;

function usdcOf(account) {
  const line = account.balances.find(
    (b) => b.asset_type !== "native" && b.asset_code === USDC_CODE && b.asset_issuer === USDC_ISSUER,
  );
  return line ? parseUsdc(line.balance) : 0n;
}

async function main() {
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

  const run = { startedAt: new Date().toISOString(), contractId, steps: [] };

  const before = unwrapResult(await cAdmin.get_stats());
  console.log(`[state] Fund balance: ${formatUsdc(before.token_balance)} USDC`);

  // Step 1 — create the request (admin signs).
  console.log("[1/create] Creating 250 USDC request: Borehole Pump Repair (MBCF-RES-001)");
  const createTx = await cAdmin.create_disbursement({
    creator: admin.publicKey(),
    recipient: recipient.publicKey(),
    amount: AMOUNT,
    category: Category.Water,
    purpose: "Borehole Pump Repair",
    resolution_ref: "MBCF-RES-001",
  });
  const sentCreate = await createTx.signAndSend();
  const createHash = sentHash(sentCreate);
  const requestId = sentCreate.result.unwrap();
  run.steps.push({ name: "create", requestId: Number(requestId), txHash: createHash });
  console.log(`[1/create] Request #${requestId} created — ${explorerTx(createHash)}`);

  // Step 2 — first signatory approves.
  const ap1 = await cS1.approve_disbursement({ signer: s1.publicKey(), request_id: requestId });
  const sentAp1 = await ap1.signAndSend();
  const ap1Hash = sentHash(sentAp1);
  run.steps.push({ name: "approve1", approvals: sentAp1.result.unwrap(), txHash: ap1Hash });
  console.log(`[2/approve-s1] Approved 1 of 2 — ${explorerTx(ap1Hash)}`);

  // Step 3 — attempt execution below threshold: the contract must refuse.
  console.log("[3/execute-attempt] Attempting execution with 1 of 2 approvals (must fail)...");
  let refusal = null;
  try {
    const badTx = await cS1.execute_disbursement({ request_id: requestId });
    await badTx.signAndSend();
  } catch (err) {
    const msg = String(err?.message ?? err);
    if (msg.includes("ThresholdNotMet") || msg.includes("#13")) refusal = "ThresholdNotMet";
    else throw new Error(`Execution failed unexpectedly: ${msg}`);
  }
  if (!refusal) throw new Error("Under-threshold execution was NOT refused!");
  run.steps.push({ name: "blockedExecution", outcome: refusal });
  console.log(`[3/execute-attempt] Refused by the contract: ${refusal}`);
  const midway = unwrapResult(await cAdmin.get_disbursement({ id: requestId }));
  if (midway.status !== 0) throw new Error("Request status changed after refused execution");

  // Step 4 — second signatory approves: threshold reached.
  const ap2 = await cS2.approve_disbursement({ signer: s2.publicKey(), request_id: requestId });
  const sentAp2 = await ap2.signAndSend();
  const ap2Hash = sentHash(sentAp2);
  run.steps.push({ name: "approve2", approvals: sentAp2.result.unwrap(), txHash: ap2Hash });
  console.log(`[4/approve-s2] Approved 2 of 2 — threshold met — ${explorerTx(ap2Hash)}`);

  // Step 5 — execute the payment (permissionless crank; admin pays fees).
  const runTx = await cAdmin.execute_disbursement({ request_id: requestId });
  const sentRun = await runTx.signAndSend();
  const runHash = sentHash(sentRun);
  const paid = sentRun.result.unwrap();
  run.steps.push({ name: "execute", txHash: runHash, executedAt: Number(paid.executed_at) });
  console.log(`[5/execute] Payment executed — ${explorerTx(runHash)}`);

  // Step 6 — verify balances on-chain.
  const after = unwrapResult(await cAdmin.get_stats());
  const finalReq = unwrapResult(await cAdmin.get_disbursement({ id: requestId }));
  const recipientUsdc = usdcOf(await horizon.loadAccount(recipient.publicKey()));
  const expected = before.token_balance - AMOUNT;
  console.log(`[6/verify] Contract ${formatUsdc(after.token_balance)} USDC | recipient ${formatUsdc(recipientUsdc)} USDC`);
  if (after.token_balance !== expected) throw new Error("Contract balance mismatch");
  if (finalReq.status !== 1) throw new Error("Request is not Paid");
  if (after.reserved !== before.reserved) throw new Error("Reserved accounting changed unexpectedly");

  run.finishedAt = new Date().toISOString();
  run.summary = {
    requestId: Number(requestId),
    amountUsdc: formatUsdc(AMOUNT),
    recipientUsdcBalance: formatUsdc(recipientUsdc),
    contractBalanceUsdc: formatUsdc(after.token_balance),
    txHashes: { create: createHash, approve1: ap1Hash, approve2: ap2Hash, execute: runHash },
  };
  writeDemoRun(run);
  console.log("\n=== DEMO SCENARIO COMPLETE ===");
  console.log(`Fund balance now: ${formatUsdc(after.token_balance)} USDC`);
  console.log(`Execute tx: ${explorerTx(runHash)}`);
}

main().catch((err) => {
  console.error("\nSCENARIO FAILED:", err?.message ?? err);
  if (err?.response) console.error(JSON.stringify(err.response?.data ?? err.response, null, 2));
  process.exit(1);
});
