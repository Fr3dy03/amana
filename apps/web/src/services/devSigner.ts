/**
 * DEVELOPMENT-ONLY local signer.
 *
 * This is not a wallet. It exists so the wallet-driven flows (connect, deposit, request,
 * approve, execute, cancel, in-app deploy) can be exercised in a real browser during
 * development and automated QA without a wallet extension.
 *
 * It is enabled only when the Vite dev server is started with VITE_AMANA_LOCAL_SIGNER set
 * to a Testnet secret key. `npm run dev` does not set it; production builds compile the
 * check out (import.meta.env.DEV is false), so getDevSignerSecret() always returns null.
 * Never commit a key and never set this variable in a deployed build.
 */
import { Keypair } from "@stellar/stellar-sdk";
import { basicNodeSigner } from "@stellar/stellar-sdk/contract";
import { ModuleType, Networks } from "@creit.tech/stellar-wallets-kit/types";

export const DEV_SIGNER_ID = "amana-local-signer";

export function getDevSignerSecret(): string | null {
  if (!import.meta.env.DEV) return null;
  const raw = import.meta.env.VITE_AMANA_LOCAL_SIGNER;
  if (typeof raw !== "string") return null;
  const secret = raw.trim();
  return /^S[A-Z2-7]{55}$/.test(secret) ? secret : null;
}

/** True when the dev server was started with a local test key configured. */
export function isDevSignerActive(): boolean {
  return getDevSignerSecret() !== null;
}

/** Minimal Stellar Wallets Kit module that signs with a local keypair (dev only). */
export class DevLocalSignerModule {
  moduleType = ModuleType.HOT_WALLET;
  productId = DEV_SIGNER_ID;
  productName = "Local test key (dev only)";
  productUrl = "http://localhost:5173";
  productIcon = "";
  private readonly keypair: Keypair;
  private readonly signer: ReturnType<typeof basicNodeSigner>;

  constructor(secret: string) {
    this.keypair = Keypair.fromSecret(secret);
    this.signer = basicNodeSigner(this.keypair, Networks.TESTNET);
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async getAddress(): Promise<{ address: string }> {
    return { address: this.keypair.publicKey() };
  }

  async signTransaction(
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string },
  ): Promise<{ signedTxXdr: string; signerAddress?: string }> {
    const res = await this.signer.signTransaction(xdr, {
      networkPassphrase: opts?.networkPassphrase ?? Networks.TESTNET,
    });
    return {
      signedTxXdr: res.signedTxXdr,
      signerAddress: res.signerAddress ?? this.keypair.publicKey(),
    };
  }

  async signAuthEntry(
    authEntry: string,
    opts?: { networkPassphrase?: string; address?: string },
  ): Promise<{ signedAuthEntry: string; signerAddress?: string }> {
    const res = await this.signer.signAuthEntry(authEntry, {
      networkPassphrase: opts?.networkPassphrase ?? Networks.TESTNET,
    });
    return {
      signedAuthEntry: res.signedAuthEntry,
      signerAddress: res.signerAddress ?? this.keypair.publicKey(),
    };
  }

  signMessage(): Promise<{ signedMessage: string; signerAddress?: string }> {
    return Promise.reject({
      code: -3,
      message: "The local test signer does not support signMessage",
    });
  }

  async getNetwork(): Promise<{ network: string; networkPassphrase: string }> {
    return { network: "TESTNET", networkPassphrase: Networks.TESTNET };
  }

  async disconnect(): Promise<void> {
    return;
  }
}
