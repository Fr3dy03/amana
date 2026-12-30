// AMANA — deploy the multi-asset amana_fund contract to Stellar Testnet and initialize it.
//
// Prerequisites:
//   1. `npm run contract:build` (writes the Wasm artifact)
//   2. A disposable administrator identity in the Stellar CLI key store:
//        stellar keys generate amana-admin --network testnet --fund
//      (the demo scripts also expect amana-s1..s3 and amana-recipient, and only then
//      are those identities used for the signatory/recipient manifest entries)
//
// Usage:
//   node scripts/deploy-testnet.mjs                      # demo defaults (MBCF-DEMO-001, 2-of-3 CLI keys, USDC+EURC)
//   node scripts/deploy-testnet.mjs --config <file>      # validated fund setup file (see /fund/setup in the app)
//   node scripts/deploy-testnet.mjs --check-config <file># validate a setup file only — no keys, no network
//
// Setup file (JSON):
//   {
//     "fundId": "MBORI-WATER-2027",          // on-chain fund reference, 1-64 characters
//     "adminIdentity": "amana-admin",        // Stellar CLI identity that signs initialize
//     "threshold": 2,                        // approvals required per payment
//     "signatories": ["G...", "G...", "G..."],
//     "assets": ["USDC", "EURC"]             // subset of the verified Testnet allowlist
//   }
//
// Outputs: deployments/testnet/deployment.json (public info only — no secrets)

import { readFileSync, existsSync } from "node:fs";
import { rpc, Operation, StrKey } from "@stellar/stellar-sdk";
import { AssembledTransaction, basicNodeSigner } from "@stellar/stellar-sdk/contract";
import { Client } from "@amana/contract-client";
import {
  WASM_PATH,
  RPC_URL,
  NETWORK_PASSPHRASE,
  ASSETS,
  USDC_SAC,
  EURC_SAC,
  EXPLORER_BASE,
  keypairFromCli,
  sha256Hex,
  writeDeployment,
  explorerTx,
  explorerContract,
  sentHash,
  unwrapResult,
} from "./lib/common.mjs";

const DEFAULT_FUND_ID = "MBCF-DEMO-001";
const DEFAULT_THRESHOLD = 2;

/** Verified Testnet assets a setup file may approve (code → SAC address). */
const APPROVED_ASSET_SACS = { USDC: USDC_SAC, EURC: EURC_SAC };

/**
 * Validate a fund setup file. Pure function (no network, no keys): used by the
 * `--check-config` mode and before a deployment starts, and safe to export for tests.
 */
export function validateSetupConfig(raw) {
  const errors = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["setup file must contain a JSON object"] };
  }
  const fundId = String(raw.fundId ?? "").trim();
  if (!fundId) errors.push("fundId is required");
  else if (fundId.length > 64) errors.push("fundId must be 64 characters or fewer");

  const adminIdentity = String(raw.adminIdentity ?? "amana-admin").trim() || "amana-admin";

  const signatories = Array.isArray(raw.signatories)
    ? raw.signatories.map((s) => String(s).trim()).filter((s) => s.length > 0)
    : [];
  if (signatories.length === 0) errors.push("at least one signatory address is required");
  if (signatories.length > 10) errors.push("at most 10 signatories are supported");
  for (const s of signatories) {
    if (!StrKey.isValidEd25519PublicKey(s)) {
      errors.push(`signatory "${s}" is not a valid Stellar account address`);
    }
  }
  if (new Set(signatories).size !== signatories.length) {
    errors.push("signatory addresses must be unique");
  }

  const threshold = Number(raw.threshold);
  if (!Number.isInteger(threshold) || threshold < 1) {
    errors.push("threshold must be a positive integer");
  } else if (signatories.length > 0 && threshold > signatories.length) {
    errors.push("threshold cannot exceed the number of signatories");
  }

  const codes = Array.isArray(raw.assets) ? raw.assets.map((c) => String(c).trim().toUpperCase()) : [];
  if (codes.length === 0) errors.push("at least one approved asset is required (USDC, EURC)");
  for (const c of codes) {
    if (!(c in APPROVED_ASSET_SACS)) errors.push(`unsupported asset "${c}" (approved: USDC, EURC)`);
  }
  if (new Set(codes).size !== codes.length) errors.push("asset codes must be unique");

  const assetSacs = codes.filter((c) => c in APPROVED_ASSET_SACS).map((c) => APPROVED_ASSET_SACS[c]);
  return { ok: errors.length === 0, errors, fundId, adminIdentity, signatories, threshold, assets: codes, assetSacs };
}

function argValue(args, flag) {
  const i = args.indexOf(flag);
  if (i < 0) return null;
  const v = args[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`${flag} needs a file path`);
  return v;
}

function loadSetupFile(path) {
  if (!existsSync(path)) throw new Error(`Setup file not found: ${path}`);
  let raw;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new Error(`Setup file is not valid JSON: ${err.message}`);
  }
  return validateSetupConfig(raw);
}

function log(step, msg) {
  console.log(`\n[${step}] ${msg}`);
}


async function main() {
  const args = process.argv.slice(2);

  // --check-config validates a setup file and exits — no keys, no network.
  const checkPath = argValue(args, "--check-config");
  if (checkPath) {
    const checked = loadSetupFile(checkPath);
    if (!checked.ok) {
      console.error("Setup file is NOT valid:");
      for (const e of checked.errors) console.error(`  - ${e}`);
      process.exit(1);
    }
    console.log("Setup file is valid:");
    console.log(
      JSON.stringify(
        {
          fundId: checked.fundId,
          adminIdentity: checked.adminIdentity,
          threshold: checked.threshold,
          signatories: checked.signatories,
          assets: checked.assets,
          assetSacs: checked.assetSacs,
        },
        null,
        2,
      ),
    );
    return;
  }

  const configPath = argValue(args, "--config");
  let cfg;
  if (configPath) {
    cfg = loadSetupFile(configPath);
    if (!cfg.ok) throw new Error(`Setup file is not valid:\n  - ${cfg.errors.join("\n  - ")}`);
  } else {
    // Demo defaults: signatory identities from the Stellar CLI store.
    const s1 = keypairFromCli("amana-s1");
    const s2 = keypairFromCli("amana-s2");
    const s3 = keypairFromCli("amana-s3");
    cfg = {
      ok: true,
      errors: [],
      fundId: DEFAULT_FUND_ID,
      adminIdentity: "amana-admin",
      threshold: DEFAULT_THRESHOLD,
      signatories: [s1.publicKey(), s2.publicKey(), s3.publicKey()],
      assets: ["USDC", "EURC"],
      assetSacs: [USDC_SAC, EURC_SAC],
    };
  }
  const fundId = cfg.fundId;
  const threshold = cfg.threshold;

  if (!existsSync(WASM_PATH)) {
    throw new Error(`Wasm not found at ${WASM_PATH}. Run \`npm run contract:build\` first.`);
  }
  const wasm = readFileSync(WASM_PATH);
  const wasmHash = sha256Hex(wasm);
  log("prep", `Wasm ${wasm.length} bytes, sha256=${wasmHash}`);

  const admin = keypairFromCli(cfg.adminIdentity);
  let recipient = null;
  try {
    recipient = keypairFromCli("amana-recipient");
  } catch {
    // Optional for configured funds: only recorded in the manifest when present.
  }
  const signer = basicNodeSigner(admin, NETWORK_PASSPHRASE);

  // 1) Upload the Wasm (content-addressed by sha256).
  log("upload", "Uploading Wasm to Testnet...");
  const uploadTx = await AssembledTransaction.buildWithOp(Operation.uploadContractWasm({ wasm }), {
    contractId: "ignored",
    method: "upload_wasm",
    parseResultXdr: (result) => result,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: admin.publicKey(),
    ...signer,
  });
  // uploadContractWasm simulates with no auth entries and no write footprint, which the
  // SDK treats as a read call; an upload still needs a signed envelope, so force it.
  const sentUpload = await uploadTx.signAndSend({ force: true });
  const uploadWasmTxHash = sentHash(sentUpload);
  log("upload", `Wasm uploaded in tx ${uploadWasmTxHash}`);
  log("upload", explorerTx(uploadWasmTxHash));

  // 2) Deploy a contract instance of the Wasm.
  log("deploy", "Deploying contract instance...");
  const deployTx = await Client.deploy({
    wasmHash,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: admin.publicKey(),
    ...signer,
  });
  const sentDeploy = await deployTx.signAndSend();
  const deployTxHash = sentHash(sentDeploy);
  const deployedClient = sentDeploy.result;
  const contractId = deployedClient.options.contractId;
  log("deploy", `Contract ID: ${contractId}`);
  log("deploy", explorerTx(deployTxHash));

  // 3) Initialize the fund: admin, immutable asset allowlist, signatories, threshold.
  log(
    "init",
    `Initializing fund ${fundId} (admin, [${cfg.assets.join(", ")}], ${cfg.signatories.length} signatories, threshold ${threshold})...`,
  );
  const initTx = await deployedClient.initialize({
    admin: admin.publicKey(),
    assets: cfg.assetSacs,
    fund_id: fundId,
    signatories: cfg.signatories,
    threshold,
  });
  const sentInit = await initTx.signAndSend();
  const initializeTxHash = sentHash(sentInit);
  log("init", `Initialized in tx ${initializeTxHash}`);

  // 4) Sanity check the on-chain configuration.
  const fund = unwrapResult(await deployedClient.get_fund());
  if (fund.admin !== admin.publicKey()) throw new Error("admin mismatch after init");
  if (fund.threshold !== threshold) throw new Error("threshold mismatch after init");
  if (fund.signatories.length !== cfg.signatories.length) {
    throw new Error("signatory count mismatch after init");
  }
  for (const s of cfg.signatories) {
    if (!fund.signatories.includes(s)) throw new Error("signatory mismatch after init");
  }
  if (fund.assets.length !== cfg.assetSacs.length || !cfg.assetSacs.every((sac) => fund.assets.includes(sac))) {
    throw new Error("asset allowlist mismatch after init");
  }
  log(
    "check",
    `Fund ${fund.fund_id} verified on-chain: ${cfg.signatories.length} signatories, threshold ${fund.threshold}, assets=${fund.assets.join(", ")}`,
  );

  const accounts = {
    admin: admin.publicKey(),
    signatories: [...cfg.signatories],
    ...(recipient ? { recipient: recipient.publicKey() } : {}),
  };
  // Keep the demo manifest shape (signatory1..n) for existing scripts.
  cfg.signatories.forEach((s, i) => {
    accounts[`signatory${i + 1}`] = s;
  });

  const deployment = {
    network: "testnet",
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    horizonUrl: "https://horizon-testnet.stellar.org",
    explorerBase: EXPLORER_BASE,
    deployedAt: new Date().toISOString(),
    contractId,
    fundId,
    wasmSha256: wasmHash,
    wasmSizeBytes: wasm.length,
    uploadWasmTxHash,
    deployTxHash,
    initializeTxHash,
    assets: ASSETS.filter((a) => cfg.assets.includes(a.code)).map((a) => ({
      ...a,
      network: "testnet",
      enabled: true,
    })),
    accounts,
    policy: {
      threshold,
      signatories: cfg.signatories.length,
      note: "Approval rule fixed at initialization — not a legal prescription for any jurisdiction.",
      signerRotation: "Not supported: the policy is fixed at initialize (a new fund means a new deployment).",
      assetPolicy:
        "Immutable allowlist fixed at initialize; enabling/disabling an asset requires a new deployment.",
    },
    links: {
      contract: explorerContract(contractId),
      uploadWasmTx: explorerTx(uploadWasmTxHash),
      deployTx: explorerTx(deployTxHash),
      initializeTx: explorerTx(initializeTxHash),
    },
  };
  writeDeployment(deployment);
  log("done", "deployment.json written. Public addresses and tx hashes only — no secrets.");
  console.log(`\nContract: ${contractId}`);
  console.log(`Explorer: ${explorerContract(contractId)}`);
}

main().catch((err) => {
  console.error("\nDEPLOY FAILED:", err?.message ?? err);
  if (err?.response) console.error("RPC/response detail:", JSON.stringify(err.response, null, 2));
  process.exit(1);
});
