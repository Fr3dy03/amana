// AMANA — wallet-driven browser flows, automated end to end (QA harness).
//
// What this does: starts the Vite dev server with VITE_AMANA_LOCAL_SIGNER set to the
// disposable Testnet keys from the Stellar CLI store (admin, then signatory 1, then
// signatory 2), drives a real Chrome browser, and exercises the wallet-signed flows
// through the UI: in-app fund deployment, deposit, request creation, a cancel, two
// signatory approvals and the payment execution. Every transaction is signed in the
// browser by the local test signer module and submitted to Stellar Testnet.
//
// It writes the resulting evidence to deployments/testnet/wallet-run.json.
//
// Requirements: Chrome installed; `npm install --no-save puppeteer-core` once;
// the demo CLI identities (amana-admin, amana-s1, amana-s2, amana-s3, amana-recipient)
// funded on Testnet. The local signer is dev-only (see apps/web/src/services/devSigner.ts).
//
// Usage: node scripts/wallet-e2e.mjs

import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import puppeteer from "puppeteer-core";
import { rpc, scValToNative } from "@stellar/stellar-sdk";
import { Client } from "@amana/contract-client";
import {
  ROOT,
  RPC_URL,
  NETWORK_PASSPHRASE,
  USDC_SAC,
  keypairFromCli,
  sha256Hex,
  explorerTx,
} from "./lib/common.mjs";

const APP = "http://localhost:5173";
const PROFILE = join(ROOT, "scripts", ".state", "wallet-e2e-profile");
const EVIDENCE_PATH = join(ROOT, "deployments", "testnet", "wallet-run.json");
const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => console.log(`[wallet-e2e] ${msg}`);

function chromePath() {
  const found = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome not found in Program Files.");
  return found;
}

async function waitForHttp(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await sleep(700);
  }
  throw new Error(`Dev server did not answer at ${url} within ${timeoutMs} ms`);
}

/** Start the Vite dev server for apps/web with the local test signer secret. */
function startDev(secret) {
  return spawn("npm.cmd", ["run", "dev", "--workspace", "apps/web"], {
    cwd: ROOT,
    env: { ...process.env, VITE_AMANA_LOCAL_SIGNER: secret },
    shell: true,
    stdio: "ignore",
  });
}

function stopDev(child) {
  if (!child || child.killed) return;
  try {
    execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } catch {
    // already gone
  }
}

async function launchBrowser() {
  return puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    userDataDir: PROFILE,
    args: ["--no-sandbox", "--disable-gpu", "--window-size=1440,1000"],
  });
}

async function newPage(browser) {
  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(90000);
  await page.setViewport({ width: 1440, height: 1000 });
  page.on("pageerror", (err) => log(`page error: ${err.message}`));
  return page;
}

async function waitText(page, text, timeout = 90000) {
  await page.waitForFunction(
    (t) => Boolean(document.body) && document.body.innerText.includes(t),
    { timeout },
    text,
  );
}

async function waitPath(page, pathname, timeout = 90000) {
  await page.waitForFunction((p) => window.location.pathname === p, { timeout }, pathname);
}

async function clickButton(page, text) {
  await page.waitForFunction(
    (t) =>
      [...document.querySelectorAll("button")].some(
        (b) => (b.textContent || "").includes(t) && !b.disabled,
      ),
    { timeout: 60000 },
    text,
  );
  await page.evaluate((t) => {
    const b = [...document.querySelectorAll("button")].find(
      (x) => (x.textContent || "").includes(t) && !x.disabled,
    );
    if (b) b.click();
  }, text);
}

async function fillInput(page, selector, value) {
  await page.waitForSelector(selector, { timeout: 30000 });
  await page.click(selector);
  await page.keyboard.down("Control");
  await page.keyboard.press("KeyA");
  await page.keyboard.up("Control");
  await page.keyboard.press("Backspace");
  await page.type(selector, value);
}

async function connectWallet(page) {
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      (x.textContent || "").includes("Connect wallet"),
    );
    if (b) b.click();
  });
  // The dev signer label appears in the sidebar once connected.
  await waitText(page, "Local test key (dev)", 30000);
  log("wallet connected (local test key)");
}

// ---------------------------------------------------------------------------
// Phase A: administrator (deploy fund in-app, deposit, create requests, cancel)
// ---------------------------------------------------------------------------
async function phaseAdmin() {
  const admin = keypairFromCli("amana-admin");
  const s1 = keypairFromCli("amana-s1");
  const s2 = keypairFromCli("amana-s2");
  const s3 = keypairFromCli("amana-s3");
  const recipient = keypairFromCli("amana-recipient");

  const dev = startDev(admin.secret());
  try {
    await waitForHttp(APP);
    const browser = await launchBrowser();
    const page = await newPage(browser);
    await page.goto(`${APP}/fund/setup`, { waitUntil: "domcontentloaded" });
    await connectWallet(page);

    log("phase A: fill the fund setup form");
    await fillInput(page, "#setup-name", "Wallet Test Fund");
    await fillInput(
      page,
      "#setup-signers",
      `${s1.publicKey()}\n${s2.publicKey()}\n${s3.publicKey()}`,
    );

    await clickButton(page, "Deploy with the connected wallet");
    log("phase A: deploying (upload Wasm, create contract, initialize)...");
    await page.waitForFunction(
      () =>
        Boolean(document.querySelector("#deploy-result")) ||
        document.body.innerText.includes("Deployment not completed"),
      { timeout: 240000 },
    );
    const deployFailure = await page.evaluate(() => {
      if (document.querySelector("#deploy-result")) return null;
      const el = [...document.querySelectorAll("p")].find((p) =>
        (p.textContent || "").includes("Deployment not completed"),
      );
      return el ? el.textContent : "unknown deploy failure";
    });
    if (deployFailure) {
      await page.screenshot({
        path: join(ROOT, "scripts", ".state", "wallet-e2e-deploy-fail.png"),
      });
      throw new Error(deployFailure);
    }
    const deployText = await page.$eval("#deploy-result", (el) => el.innerText);
    const contractId = (deployText.match(/C[A-Z2-7]{55}/) ?? [])[0];
    const hashes = deployText.match(/[0-9a-f]{64}/g) ?? [];
    if (!contractId || hashes.length < 3) {
      throw new Error(`deploy result incomplete: ${deployText}`);
    }
    const [uploadTxHash, deployTxHash, initializeTxHash] = hashes;
    log(`phase A: fund deployed at ${contractId}`);
    log(`  upload     ${explorerTx(uploadTxHash)}`);
    log(`  deploy     ${explorerTx(deployTxHash)}`);
    log(`  initialize ${explorerTx(initializeTxHash)}`);

    await clickButton(page, "Use this fund now");
    await waitPath(page, "/dashboard");
    await waitText(page, "Wallet Test Fund");
    await connectWallet(page);

    log("phase A: deposit 1 USDC through the deposit form");
    await page.goto(`${APP}/fund`, { waitUntil: "domcontentloaded" });
    await waitText(page, "Wallet Test Fund");
    await connectWallet(page);
    await fillInput(page, "#deposit-amount", "1");
    await clickButton(page, "Deposit 1 USDC");
    await waitText(page, "Confirmed on-chain", 120000);

    log("phase A: create request #1 (USDC 0.25, Pump inspection)");
    await page.goto(`${APP}/disbursements/new`, { waitUntil: "domcontentloaded" });
    await waitText(page, "New request");
    await connectWallet(page);
    await fillInput(page, "#amount", "0.25");
    await fillInput(page, "#recipient", recipient.publicKey());
    await fillInput(page, "#purpose", "Pump inspection");
    await fillInput(page, "#resolution", "WTRES-001");
    await clickButton(page, "Submit for approval");
    await waitPath(page, "/disbursements/1");
    await waitText(page, "Pending approval");
    log("phase A: request #1 created");

    log("phase A: create request #2 and cancel it");
    await page.goto(`${APP}/disbursements/new`, { waitUntil: "domcontentloaded" });
    await waitText(page, "New request");
    await connectWallet(page);
    await fillInput(page, "#amount", "0.25");
    await fillInput(page, "#recipient", recipient.publicKey());
    await fillInput(page, "#purpose", "Cancel flow check");
    await fillInput(page, "#resolution", "WTRES-002");
    await clickButton(page, "Submit for approval");
    await waitPath(page, "/disbursements/2");
    await clickButton(page, "Cancel request");
    await clickButton(page, "Confirm cancel");
    await waitText(page, "Reserved funds released", 120000);
    log("phase A: request #2 cancelled");

    await browser.close();
    return {
      fundName: "Wallet Test Fund",
      admin: admin.publicKey(),
      signatories: [s1.publicKey(), s2.publicKey(), s3.publicKey()],
      recipient: recipient.publicKey(),
      contractId,
      uploadTxHash,
      deployTxHash,
      initializeTxHash,
    };
  } finally {
    stopDev(dev);
  }
}

// ---------------------------------------------------------------------------
// Phase B / C: signatories approve (and the second one executes)
// ---------------------------------------------------------------------------
async function phaseApprove(identity, expectText) {
  const signer = keypairFromCli(identity);
  const dev = startDev(signer.secret());
  try {
    await waitForHttp(APP);
    const browser = await launchBrowser();
    const page = await newPage(browser);
    await page.goto(`${APP}/disbursements/1`, { waitUntil: "domcontentloaded" });
    await connectWallet(page);
    await clickButton(page, "Approve request");
    await waitText(page, expectText, 150000);
    log(`phase: ${identity} approved (${expectText})`);
    await browser.close();
  } finally {
    stopDev(dev);
  }
}

async function phaseExecute(identity) {
  const signer = keypairFromCli(identity);
  const dev = startDev(signer.secret());
  try {
    await waitForHttp(APP);
    const browser = await launchBrowser();
    const page = await newPage(browser);
    await page.goto(`${APP}/disbursements/1`, { waitUntil: "domcontentloaded" });
    await connectWallet(page);
    await clickButton(page, "Approve request");
    await waitText(page, "2 of 2 approvals", 150000);
    log(`phase: ${identity} approved (2 of 2 approvals)`);
    await clickButton(page, "Execute payment");
    await waitText(page, "Payment executed", 150000);
    log("phase: payment executed from the browser");
    await browser.close();
  } finally {
    stopDev(dev);
  }
}

// ---------------------------------------------------------------------------
// Evidence: read the new fund back from chain and write wallet-run.json
// ---------------------------------------------------------------------------
async function collectEvidence(run, startedAt) {
  const server = new rpc.Server(RPC_URL);
  const client = new Client({
    contractId: run.contractId,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  const unwrap = (tx) => {
    const r = tx.result;
    return r && typeof r.isOk === "function" ? r.unwrap() : r;
  };

  const fund = unwrap(await client.get_fund());
  const d1 = unwrap(await client.get_disbursement({ id: 1n }));
  const d2 = unwrap(await client.get_disbursement({ id: 2n }));
  const stats = unwrap(await client.get_stats());

  const deployTx = await server.getTransaction(run.deployTxHash);
  const events = [];
  let cursor;
  for (;;) {
    const res = await server.getEvents({
      startLedger: cursor ? undefined : deployTx.ledger,
      filters: [{ type: "contract", contractIds: [run.contractId] }],
      cursor,
      limit: 100,
    });
    events.push(...res.events);
    if (res.events.length < 100) break;
    cursor = res.cursor;
  }

  const txFor = (kind, id) => {
    const ev = events.find((e) => {
      if (scValToNative(e.topic[0]) !== kind) return false;
      if (id === undefined) return true;
      return BigInt(scValToNative(e.topic[1])) === id;
    });
    return ev?.txHash;
  };
  const allTxOf = (kind, id) =>
    events
      .filter(
        (e) =>
          scValToNative(e.topic[0]) === kind && BigInt(scValToNative(e.topic[1])) === id,
      )
      .map((e) => e.txHash);

  const approvals = allTxOf("disbursement_approved", 1n);
  const wasmSha = sha256Hex(
    readFileSync(join(ROOT, "apps", "web", "public", "amana_fund.wasm")),
  );

  const artifact = {
    startedAt,
    finishedAt: new Date().toISOString(),
    description:
      "Wallet-driven flows exercised in a real browser against Stellar Testnet. The Vite dev server was started with the local test signer module (dev only) using the disposable CLI keys; every transaction was signed in the browser page and submitted through Stellar RPC.",
    fundName: run.fundName,
    fundId: fund.fund_id,
    contractId: run.contractId,
    wasmSha256: wasmSha,
    uploadTxHash: run.uploadTxHash,
    deployTxHash: run.deployTxHash,
    initializeTxHash: run.initializeTxHash,
    accounts: {
      admin: run.admin,
      signatories: run.signatories,
      recipient: run.recipient,
    },
    deposit: { asset: "USDC", sac: USDC_SAC, amount: "1", txHash: txFor("deposit") },
    requests: [
      {
        id: 1,
        purpose: d1.purpose,
        asset: d1.asset,
        amount: "0.25",
        status: "Paid",
        txHashes: {
          create: txFor("disbursement_created", 1n),
          approve1: approvals[0],
          approve2: approvals[1],
          execute: txFor("disbursement_paid", 1n),
        },
      },
      {
        id: 2,
        purpose: d2.purpose,
        asset: d2.asset,
        amount: "0.25",
        status: "Cancelled",
        txHashes: {
          create: txFor("disbursement_created", 2n),
          cancel: txFor("disbursement_cancelled", 2n),
        },
      },
    ],
    balances: stats.map((s) => ({
      asset: s.asset,
      tokenBalance: s.token_balance.toString(),
      totalDeposited: s.total_deposited.toString(),
      totalPaid: s.total_paid.toString(),
      reserved: s.reserved.toString(),
    })),
    txHashes: [...new Set(events.map((e) => e.txHash))],
  };
  writeFileSync(EVIDENCE_PATH, `${JSON.stringify(artifact, null, 2)}\n`);
  return artifact;
}

async function main() {
  const startedAt = new Date().toISOString();
  if (existsSync(PROFILE)) rmSync(PROFILE, { recursive: true, force: true });
  mkdirSync(join(ROOT, "scripts", ".state"), { recursive: true });

  log("phase A: administrator");
  const run = await phaseAdmin();
  log("phase B: signatory 1 approves");
  await phaseApprove("amana-s1", "1 of 2 approvals");
  log("phase C: signatory 2 approves and the payment executes");
  await phaseExecute("amana-s2");

  log("collecting evidence");
  const artifact = await collectEvidence(run, startedAt);
  if (existsSync(PROFILE)) rmSync(PROFILE, { recursive: true, force: true });

  console.log("\n=== WALLET E2E COMPLETE ===");
  console.log(`Fund: ${artifact.fundName} (${artifact.fundId}) at ${artifact.contractId}`);
  console.log(`Requests: #1 ${artifact.requests[0].status}, #2 ${artifact.requests[1].status}`);
  console.log(
    `Recorded ${artifact.txHashes.length} transaction hashes in deployments/testnet/wallet-run.json`,
  );
  console.log(
    `Contract explorer: https://stellar.expert/explorer/testnet/contract/${artifact.contractId}`,
  );
}

main().catch((err) => {
  console.error("\nWALLET E2E FAILED:", err?.message ?? err);
  process.exit(1);
});
