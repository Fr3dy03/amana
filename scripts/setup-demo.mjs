// AMANA — prepare the demo fund on Stellar Testnet.
//
//   1. Ensure USDC trustlines for the admin (depositor) and recipient.
//   2. Convert friendbot XLM -> official Testnet USDC via a classic DEX
//      path payment (strict send) — the SDEX has a live XLM/USDC book.
//   3. Deposit 1,000 USDC into the fund contract (admin signs deposit()).
//
// Usage: node scripts/setup-demo.mjs
// Appends public tx hashes to deployments/testnet/deployment.json.

import {
  Horizon,
  TransactionBuilder,
  Operation,
  Asset,
  BASE_FEE,
  Memo,
} from "@stellar/stellar-sdk";
import {
  HORIZON_URL,
  NETWORK_PASSPHRASE,
  USDC_CODE,
  USDC_ISSUER,
  ONE_USDC,
  keypairFromCli,
  readDeployment,
  writeDeployment,
  makeClient,
  unwrapResult,
  sentHash,
  formatUsdc,
  parseUsdc,
  explorerTx,
} from "./lib/common.mjs";

const USDC = new Asset(USDC_CODE, USDC_ISSUER);
const DEPOSIT_USDC = 1000n * ONE_USDC; // 1,000 USDC (7 decimals)
const SWAP_XLM = "700"; // ≈1,100+ USDC at the observed testnet book (~1.6 USDC/XLM)
const TIMEOUT = 120;

const log = (step, msg) => console.log(`[${step}] ${msg}`);

function usdcBalanceOf(account) {
  const line = account.balances.find(
    (b) => b.asset_type !== "native" && b.asset_code === USDC_CODE && b.asset_issuer === USDC_ISSUER,
  );
  return line ? parseUsdc(line.balance) : 0n;
}

async function ensureTrustline(horizon, kp) {
  const acct = await horizon.loadAccount(kp.publicKey());
  if (acct.balances.some((b) => b.asset_code === USDC_CODE)) return null;
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.changeTrust({ asset: USDC }))
    .setTimeout(TIMEOUT)
    .build();
  tx.sign(kp);
  const res = await horizon.submitTransaction(tx);
  return res.hash;
}

async function quoteStrictSend(xlmAmount) {
  const url =
    `${HORIZON_URL}/paths/strict-send?source_asset_type=native` +
    `&source_amount=${encodeURIComponent(xlmAmount)}` +
    `&destination_assets=${encodeURIComponent(`${USDC_CODE}:${USDC_ISSUER}`)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`path quote failed: HTTP ${res.status}`);
  const json = await res.json();
  const best = json?._embedded?.records?.[0];
  if (!best) throw new Error("No XLM->USDC path found on Testnet SDEX");
  return best.destination_amount;
}

async function swapXlmForUsdc(horizon, kp, xlmAmount) {
  const quoted = await quoteStrictSend(xlmAmount);
  // 3% slippage guard, BigInt math only.
  const destMin = formatUsdc((parseUsdc(quoted) * 97n) / 100n);
  log("swap", `Quote: ${xlmAmount} XLM -> ~${quoted} USDC (destMin ${destMin})`);
  const acct = await horizon.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(acct, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(
      Operation.pathPaymentStrictSend({
        sendAsset: Asset.native(),
        sendAmount: xlmAmount,
        destination: kp.publicKey(),
        destAsset: USDC,
        destMin,
        path: [],
      }),
    )
    .addMemo(Memo.text("AMANA demo USDC"))
    .setTimeout(TIMEOUT)
    .build();
  tx.sign(kp);
  const res = await horizon.submitTransaction(tx);
  log("swap", `Swapped via SDEX in tx ${res.hash}`);
  log("swap", explorerTx(res.hash));
  return res.hash;
}

async function main() {
  const deployment = readDeployment();
  const contractId = deployment.contractId;
  const admin = keypairFromCli("amana-admin");
  const recipient = keypairFromCli("amana-recipient");
  const horizon = new Horizon.Server(HORIZON_URL);
  const client = makeClient(contractId, admin);

  const statsBefore = unwrapResult(await client.get_stats());
  log("fund", `Fund token balance now: ${formatUsdc(statsBefore.token_balance)} USDC`);
  const demo = deployment.demo ?? {};

  if (statsBefore.token_balance >= DEPOSIT_USDC) {
    log("fund", "Fund already holds >= 1,000 USDC — skipping swap and deposit.");
  } else {
    demo.trustlineAdminTx = await ensureTrustline(horizon, admin);
    if (demo.trustlineAdminTx) log("trust", `Admin USDC trustline tx ${demo.trustlineAdminTx}`);
    demo.trustlineRecipientTx = await ensureTrustline(horizon, recipient);
    if (demo.trustlineRecipientTx) log("trust", `Recipient USDC trustline tx ${demo.trustlineRecipientTx}`);

    let adminUsdc = usdcBalanceOf(await horizon.loadAccount(admin.publicKey()));
    log("swap", `Admin USDC balance: ${formatUsdc(adminUsdc)}`);
    if (adminUsdc < DEPOSIT_USDC) {
      demo.swapXlmSpent = SWAP_XLM;
      demo.swapTxHash = await swapXlmForUsdc(horizon, admin, SWAP_XLM);
      adminUsdc = usdcBalanceOf(await horizon.loadAccount(admin.publicKey()));
      log("swap", `Admin USDC balance after swap: ${formatUsdc(adminUsdc)}`);
    }
    if (adminUsdc < DEPOSIT_USDC) throw new Error("Admin USDC still below 1,000 after swap");

    log("deposit", "Depositing 1,000 USDC into the fund contract...");
    const depTx = await client.deposit({ from: admin.publicKey(), amount: DEPOSIT_USDC });
    const sent = await depTx.signAndSend();
    demo.depositTxHash = sentHash(sent);
    demo.depositedUsdc = "1000";
    log("deposit", `Deposit confirmed in tx ${demo.depositTxHash}`);
    log("deposit", explorerTx(demo.depositTxHash));
  }

  const statsAfter = unwrapResult(await client.get_stats());
  log("fund", `Fund balance: ${formatUsdc(statsAfter.token_balance)} USDC`);
  log("fund", `Reserved ${formatUsdc(statsAfter.reserved)} | Available ${formatUsdc(statsAfter.available)}`);
  if (statsAfter.token_balance < DEPOSIT_USDC) throw new Error("Fund below 1,000 USDC after setup");

  deployment.demo = demo;
  writeDeployment(deployment);
  log("done", "Demo fund is ready (deployment.json updated).");
}

main().catch((err) => {
  console.error("\nSETUP FAILED:", err?.message ?? err);
  if (err?.response) console.error("detail:", JSON.stringify(err.response?.data ?? err.response, null, 2));
  process.exit(1);
});
