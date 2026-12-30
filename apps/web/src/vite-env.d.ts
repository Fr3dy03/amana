/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dev-server only: Testnet secret key used by the local test signer. Never set in a build. */
  readonly VITE_AMANA_LOCAL_SIGNER?: string;
}

