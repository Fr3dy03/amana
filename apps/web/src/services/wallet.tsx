import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { Networks } from "@creit.tech/stellar-wallets-kit/types";
import { AlbedoModule } from "@creit.tech/stellar-wallets-kit/modules/albedo";
import { HanaModule } from "@creit.tech/stellar-wallets-kit/modules/hana";
import { LobstrModule } from "@creit.tech/stellar-wallets-kit/modules/lobstr";
import { RabetModule } from "@creit.tech/stellar-wallets-kit/modules/rabet";
import { VarialModule } from "@creit.tech/stellar-wallets-kit/modules/varial";
import { xBullModule } from "@creit.tech/stellar-wallets-kit/modules/xbull";
import { NETWORK_PASSPHRASE } from "./config";
import { DEV_SIGNER_ID, DevLocalSignerModule, getDevSignerSecret } from "./devSigner";

let kitInitialized = false;
function ensureKit(): void {
  if (kitInitialized) return;
  const devSecret = getDevSignerSecret();
  StellarWalletsKit.init({
    modules: [
      ...(devSecret ? [new DevLocalSignerModule(devSecret)] : []),
      new VarialModule(),
      new xBullModule(),
      new AlbedoModule(),
      new LobstrModule(),
      new HanaModule(),
      new RabetModule(),
    ],
    network: Networks.TESTNET,
  });
  kitInitialized = true;
}

export interface WalletState {
  address: string | null;
  connecting: boolean;
  /** true when the wallet's selected network matches Stellar Testnet */
  networkOk: boolean;
  error: string | null;
}

export interface WalletApi extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  checkNetwork: () => Promise<boolean>;
  signTransaction: (
    xdr: string,
    opts?: { address?: string },
  ) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
  signAuthEntry: (
    authEntry: string,
    opts?: { address?: string },
  ) => Promise<{ signedAuthEntry: string; signerAddress?: string }>;
}

const WalletContext = createContext<WalletApi | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    address: null,
    connecting: false,
    networkOk: true,
    error: null,
  });

  const checkNetwork = useCallback(async (): Promise<boolean> => {
    try {
      const net = await StellarWalletsKit.getNetwork();
      const ok = net.networkPassphrase === NETWORK_PASSPHRASE;
      setState((s) => ({ ...s, networkOk: ok }));
      return ok;
    } catch {
      // Some wallets cannot report the network; do not block on this.
      return true;
    }
  }, []);

  const connect = useCallback(async () => {
    ensureKit();
    setState((s) => ({ ...s, connecting: true, error: null }));
    try {
      // Dev-server only (QA harness): when a local test key is configured, select the
      // local signer module directly instead of opening the wallet picker.
      let address: string;
      if (getDevSignerSecret()) {
        StellarWalletsKit.setWallet(DEV_SIGNER_ID);
        ({ address } = await StellarWalletsKit.fetchAddress());
      } else {
        ({ address } = await StellarWalletsKit.authModal());
      }
      setState((s) => ({ ...s, address, connecting: false }));
      await checkNetwork();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setState((s) => ({
        ...s,
        connecting: false,
        error: /reject|decline|denied|cancel/i.test(message)
          ? null
          : "Could not connect a wallet. Install a supported Stellar wallet (Varial, xBull, Albedo, LOBSTR, Hana or Rabet) and try again.",
      }));
    }
  }, [checkNetwork]);

  const disconnect = useCallback(async () => {
    try {
      ensureKit();
      await StellarWalletsKit.disconnect();
    } catch {
      // ignore — we clear local state regardless
    }
    setState({ address: null, connecting: false, networkOk: true, error: null });
  }, []);

  const signTransaction = useCallback(
    async (xdr: string, opts?: { address?: string }) => {
      ensureKit();
      return StellarWalletsKit.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: opts?.address ?? state.address ?? undefined,
      });
    },
    [state.address],
  );

  const signAuthEntry = useCallback(
    async (authEntry: string, opts?: { address?: string }) => {
      ensureKit();
      return StellarWalletsKit.signAuthEntry(authEntry, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: opts?.address ?? state.address ?? undefined,
      });
    },
    [state.address],
  );

  // Re-verify the wallet network whenever the tab regains focus.
  useEffect(() => {
    if (!state.address) return;
    const onFocus = () => void checkNetwork();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [state.address, checkNetwork]);

  const api = useMemo<WalletApi>(
    () => ({ ...state, connect, disconnect, checkNetwork, signTransaction, signAuthEntry }),
    [state, connect, disconnect, checkNetwork, signTransaction, signAuthEntry],
  );

  return <WalletContext.Provider value={api}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletApi {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}
