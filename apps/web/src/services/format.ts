import { EXPLORER_BASE } from "./config";

export function shortAddr(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 1) return address;
  return `${address.slice(0, chars)}…${address.slice(-chars)}`;
}

export function shortHash(hash: string): string {
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

/** Deterministic UTC date-time formatting. */
export function formatDateTime(unixSeconds: number | bigint): string {
  const secs = Number(unixSeconds);
  if (!Number.isFinite(secs) || secs <= 0) return "—";
  const date = new Date(secs * 1000);
  const formatted = date.toLocaleString("en-GB", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${formatted} UTC`;
}

export function explorerTx(hash: string): string {
  return `${EXPLORER_BASE}/tx/${hash}`;
}

export function explorerContract(contractId: string): string {
  return `${EXPLORER_BASE}/contract/${contractId}`;
}

export function explorerAccount(address: string): string {
  return `${EXPLORER_BASE}/account/${address}`;
}

export function explorerAsset(code: string, issuer: string): string {
  return `${EXPLORER_BASE}/asset/${code}-${issuer}`;
}
