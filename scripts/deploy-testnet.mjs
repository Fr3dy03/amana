// AMANA — deploy the multi-asset amana_fund contract to Stellar Testnet and initialize it.
//
// Prerequisites:
//   1. `npm run contract:build` (writes the Wasm artifact)
//   2. Disposable identities in the Stellar CLI key store:
//        stellar keys generate amana-admin --network testnet --fund
//        stellar keys generate amana-s1 --network testnet --fund
//        stellar keys generate amana-s2 --network testnet --fund
//        stellar keys generate amana-s3 --network testnet --fund
//        stellar keys generate amana-recipient --network testnet --fund
//
// Usage: node scripts/deploy-testnet.mjs
//
// Outputs: deployments/testnet/deployment.json (public info only — no secrets)

import { readFileSync, existsSync } from "node:fs";
import { rpc, Operation } from "@stellar/stellar-sdk";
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

const FUND_ID = "MBCF-DEMO-001";
const THRESHOLD = 2;

function log(step, msg) {
  console.log(`\n[${step}] ${msg}`);
}

async function main() {
  if (!existsSync(WASM_PATH)) {
    throw new Error(`Wasm not found at ${WASM_PATH}. Run \`npm run contract:build\` first.`);
  }
  const wasm = readFileSync(WASM_PATH);
  const wasmHash = sha256Hex(wasm);
  log("prep", `Wasm ${wasm.length} bytes, sha256=${wasmHash}`);

  const admin = keypairFromCli("amana-admin");
  const s1 = keypairFromCli("amana-s1");
  const s2 = keypairFromCli("amana-s2");
  const s3 = keypairFromCli("amana-s3");
  const recipient = keypairFromCli("amana-recipient");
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
  const sentUpload = await uploadTx.signAndSend();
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

  // 3) Initialize the fund: admin, immutable asset allowlist (USDC + EURC SACs),
  //    signatories, threshold 2-of-3.
  log("init", "Initializing fund (admin, [USDC SAC, EURC SAC], 3 signatories, threshold 2)...");
  const initTx = await deployedClient.initialize({
    admin: admin.publicKey(),
    assets: [USDC_SAC, EURC_SAC],
    fund_id: FUND_ID,
    signatories: [s1.publicKey(), s2.publicKey(), s3.publicKey()],
    threshold: THRESHOLD,
  });
  const sentInit = await initTx.signAndSend();
  const initializeTxHash = sentHash(sentInit);
  log("init", `Initialized in tx ${initializeTxHash}`);

  // 4) Sanity check the on-chain configuration.
  const fund = unwrapResult(await deployedClient.get_fund());
  if (fund.admin !== admin.publicKey()) throw new Error("admin mismatch after init");
  if (fund.threshold !== THRESHOLD) throw new Error("threshold mismatch after init");
  if (fund.signatories.length !== 3) throw new Error("signatory count mismatch after init");
  if (fund.assets.length !== 2 || !fund.assets.includes(USDC_SAC) || !fund.assets.includes(EURC_SAC)) {
    throw new Error("asset allowlist mismatch after init");
  }
  log(
    "check",
    `Fund ${fund.fund_id} verified on-chain: 3 signatories, threshold ${fund.threshold}, assets=${fund.assets.join(", ")}`,
  );

  const deployment = {
    network: "testnet",
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    horizonUrl: "https://horizon-testnet.stellar.org",
    explorerBase: EXPLORER_BASE,
    deployedAt: new Date().toISOString(),
    contractId,
    fundId: FUND_ID,
    wasmSha256: wasmHash,
    wasmSizeBytes: wasm.length,
    uploadWasmTxHash,
    deployTxHash,
    initializeTxHash,
    assets: ASSETS.map((a) => ({
      ...a,
      network: "testnet",
      enabled: true,
    })),
    accounts: {
      admin: admin.publicKey(),
      signatory1: s1.publicKey(),
      signatory2: s2.publicKey(),
      signatory3: s3.publicKey(),
      recipient: recipient.publicKey(),
    },
    policy: {
      threshold: THRESHOLD,
      signatories: 3,
      note: "Demonstration setting (2-of-3) — not a legal prescription for any jurisdiction.",
      signerRotation: "Not supported in this MVP: the policy is fixed at initialize.",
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
