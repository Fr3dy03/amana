import { Operation, type xdr } from "@stellar/stellar-sdk";
import { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { Client } from "@amana/contract-client";
import { RPC_URL, NETWORK_PASSPHRASE } from "./config";
import { assetByCode, type AssetInfo } from "./assets";
import type { WalletApi } from "./wallet";

export type DeployStage = "wasm" | "upload" | "deploy" | "initialize" | "done";

export interface DeployProgress {
  stage: DeployStage;
  message: string;
  hash?: string;
}

export interface DeployInput {
  wallet: WalletApi;
  fundId: string;
  fundName: string;
  threshold: number;
  signatories: string[];
  assetCodes: string[];
}

export interface DeployResult {
  contractId: string;
  wasmSha256: string;
  wasmSizeBytes: number;
  uploadTxHash: string;
  deployTxHash: string;
  initializeTxHash: string;
  admin: string;
  assets: { code: string; sac: string; name: string; issuer: string }[];
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function sentHashOf(sent: {
  sendTransactionResponse?: { hash?: string };
  getTransactionResponse?: { txHash?: string };
}): string {
  return sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? "";
}

async function fetchWasm(): Promise<{ wasm: Uint8Array; bytes: ArrayBuffer }> {
  const url = `${import.meta.env.BASE_URL}amana_fund.wasm`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Could not load the contract Wasm (HTTP ${res.status}). Run "npm run wasm:sync" and reload.`,
    );
  }
  const bytes = await res.arrayBuffer();
  return { wasm: new Uint8Array(bytes), bytes };
}

/**
 * Deploy and initialize a new amana_fund contract from the browser. The connected wallet
 * signs every step (Wasm upload, contract creation, initialization) and becomes the fund
 * administrator. Returns the hashes so the page can show evidence.
 */
export async function deployFund(
  input: DeployInput,
  onProgress: (p: DeployProgress) => void,
): Promise<DeployResult> {
  const { wallet } = input;
  if (!wallet.address) throw new Error("Connect a wallet first.");
  const onTestnet = await wallet.checkNetwork();
  if (!onTestnet) {
    throw new Error("Your wallet is not on Testnet. Switch to Testnet and try again.");
  }
  const address = wallet.address;

  const assets: AssetInfo[] = input.assetCodes.map((code) => {
    const a = assetByCode(code);
    if (!a) throw new Error(`Unknown asset ${code}`);
    return a;
  });
  if (assets.length === 0) throw new Error("Choose at least one currency.");

  onProgress({ stage: "wasm", message: "Loading the contract Wasm..." });
  const { wasm, bytes } = await fetchWasm();
  const wasmSha256 = toHex(await crypto.subtle.digest("SHA-256", bytes));

  const signTransaction = (xdrStr: string, opts?: { address?: string }) =>
    wallet.signTransaction(xdrStr, { address: opts?.address ?? address });
  const signAuthEntry = (entry: string, opts?: { address?: string }) =>
    wallet.signAuthEntry(entry, { address: opts?.address ?? address });

  onProgress({
    stage: "upload",
    message: "1 of 3: installing the contract code (upload Wasm)...",
  });
  const uploadTx = await AssembledTransaction.buildWithOp(
    Operation.uploadContractWasm({ wasm }),
    {
      contractId: "ignored",
      method: "upload_wasm",
      parseResultXdr: (result: xdr.ScVal) => result,
      rpcUrl: RPC_URL,
      networkPassphrase: NETWORK_PASSPHRASE,
      publicKey: address,
      signTransaction,
      signAuthEntry,
    },
  );
  // Note: Soroban RPC simulation of uploadContractWasm reports no auth entries and no
  // write-footprint entries, so the SDK's "read call" heuristic would refuse to sign.
  // An upload still needs a signed envelope and pays a resource fee (minResourceFee), so
  // the SDK's documented override is used here.
  const sentUpload = await uploadTx.signAndSend({ force: true });
  const uploadTxHash = sentHashOf(sentUpload);
  if (!uploadTxHash) throw new Error("The Wasm upload did not return a transaction hash.");
  onProgress({ stage: "upload", message: "Contract code installed.", hash: uploadTxHash });

  onProgress({ stage: "deploy", message: "2 of 3: creating the fund contract..." });
  const deployTx = await Client.deploy({
    wasmHash: wasmSha256,
    format: "hex",
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: address,
    signTransaction,
    signAuthEntry,
  });
  const sentDeploy = await deployTx.signAndSend();
  const deployTxHash = sentHashOf(sentDeploy);
  if (!deployTxHash) throw new Error("The contract deployment did not return a transaction hash.");
  const deployed = sentDeploy.result;
  const contractId = deployed.options.contractId;
  if (!contractId) throw new Error("The deployment did not return a contract address.");
  onProgress({ stage: "deploy", message: "Contract created.", hash: deployTxHash });

  onProgress({
    stage: "initialize",
    message: "3 of 3: initializing the fund with your configuration...",
  });
  const initTx = await deployed.initialize({
    admin: address,
    assets: assets.map((a) => a.sacAddress),
    fund_id: input.fundId,
    signatories: input.signatories,
    threshold: input.threshold,
  });
  const sentInit = await initTx.signAndSend();
  const initializeTxHash = sentHashOf(sentInit);
  if (!initializeTxHash) throw new Error("The initialization did not return a transaction hash.");
  onProgress({ stage: "initialize", message: "Fund initialized.", hash: initializeTxHash });
  onProgress({ stage: "done", message: "Fund deployed." });

  return {
    contractId,
    wasmSha256,
    wasmSizeBytes: wasm.length,
    uploadTxHash,
    deployTxHash,
    initializeTxHash,
    admin: address,
    assets: assets.map((a) => ({
      code: a.code,
      sac: a.sacAddress,
      name: a.name,
      issuer: a.issuer,
    })),
  };
}
