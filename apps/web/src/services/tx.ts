import type { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { Client } from "@amana/contract-client";
import { CONTRACT_ID, RPC_URL, NETWORK_PASSPHRASE } from "./config";
import { describeError } from "./stellar";
import type { WalletApi } from "./wallet";

export type TxPhase =
  | "idle"
  | "simulating"
  | "awaiting-wallet"
  | "submitting"
  | "pending"
  | "confirmed"
  | "failed"
  | "rejected";

export interface TxProgress {
  phase: TxPhase;
  hash?: string;
  message?: string;
}

/** A contract client bound to the connected wallet's signer callbacks. */
export function walletClient(wallet: WalletApi): Client {
  if (!wallet.address) throw new Error("Wallet not connected");
  const address = wallet.address;
  return new Client({
    contractId: CONTRACT_ID,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: address,
    signTransaction: (xdr, opts) =>
      wallet.signTransaction(xdr, { address: opts?.address ?? address }),
    signAuthEntry: (entry, opts) =>
      wallet.signAuthEntry(entry, { address: opts?.address ?? address }),
  });
}

export interface RunTxResult<T> {
  hash: string;
  result: T;
  /** status reported by the network at the time send() returned */
  networkStatus: "SUCCESS" | "FAILED" | "UNKNOWN";
}

/**
 * Orchestrate one wallet-signed contract invocation:
 * simulate -> sign in wallet -> submit -> poll until the network says
 * SUCCESS or FAILED. A timeout is reported as "pending" (never "confirmed").
 */
export async function runTx<T>(args: {
  wallet: WalletApi;
  build: (client: Client) => Promise<AssembledTransaction<T>>;
  onProgress?: (p: TxProgress) => void;
}): Promise<RunTxResult<T>> {
  const { wallet, build, onProgress } = args;
  const report = (p: TxProgress) => onProgress?.(p);

  if (!wallet.address) throw new Error("Connect a wallet first.");
  const onTestnet = await wallet.checkNetwork();
  if (!onTestnet) {
    const message = "Your wallet is not on Testnet. Switch to Testnet and try again.";
    report({ phase: "failed", message });
    throw new Error(message);
  }

  // 1) Simulate / assemble (also performs contract-level validation).
  report({ phase: "simulating" });
  let assembled: AssembledTransaction<T>;
  try {
    assembled = await build(walletClient(wallet));
  } catch (err) {
    const message = describeError(err);
    report({ phase: "failed", message });
    throw new Error(message);
  }

  // 2) Ask the wallet to sign envelope + auth entries.
  report({ phase: "awaiting-wallet" });
  try {
    await assembled.sign();
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    if (/reject|decline|denied|cancel/i.test(raw)) {
      report({ phase: "rejected", message: "Signature request was rejected in the wallet." });
      throw new Error("Signature rejected");
    }
    const message = describeError(err);
    report({ phase: "failed", message });
    throw new Error(message);
  }

  // 3) Submit and watch.
  report({ phase: "submitting" });
  let lastHash: string | undefined;
  try {
    const sent = await assembled.send({
      onSubmitted: (resp) => {
        lastHash = resp?.hash ?? lastHash;
        report({ phase: "pending", hash: lastHash });
      },
      onProgress: () => undefined,
    });
    const hash = sent.sendTransactionResponse?.hash ?? lastHash ?? "";
    const status = sent.getTransactionResponse?.status;
    if (status === "SUCCESS") {
      report({ phase: "confirmed", hash });
      return { hash, result: sent.result, networkStatus: "SUCCESS" };
    }
    if (status === "FAILED") {
      const message = "The transaction failed on-chain.";
      report({ phase: "failed", hash, message });
      throw new Error(message);
    }
    const message =
      "Transaction submitted but not yet confirmed. It may still succeed — track its hash.";
    report({ phase: "pending", hash, message });
    throw new Error(message);
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    if (/not yet confirmed|failed on-chain/i.test(raw)) throw err;
    // Timeout after submission: keep the hash visible, stay "pending" honestly.
    if (lastHash && /timeout|timed out|still pending/i.test(raw)) {
      report({
        phase: "pending",
        hash: lastHash,
        message: "Still waiting for network confirmation — check the hash in the explorer.",
      });
      throw new Error("Transaction still pending");
    }
    const message = describeError(err);
    report({ phase: "failed", hash: lastHash, message });
    throw new Error(message);
  }
}
