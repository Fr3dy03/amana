import { EXPLORER_BASE } from "./config";

/** 1 USDC in base units (7 decimals). */
export const ONE_USDC = 10_000_000n;

/** Format base units as a human USDC string using BigInt math only. */
export function formatUsdc(baseUnits: bigint, opts?: { trimZeroCents?: boolean }): string {
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const whole = abs / ONE_USDC;
  const frac = (abs % ONE_USDC).toString().padStart(7, "0");
  const cents = frac.slice(0, 2);
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body =
    opts?.trimZeroCents && cents === "00" ? wholeStr : `${wholeStr}.${cents}`;
  return negative ? `-${body}` : body;
}

export type ParseResult = { ok: true; value: bigint } | { ok: false; error: string };

/** Parse a decimal USDC input ("250", "250.5") into base units. */
export function parseUsdcInput(text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { ok: false, error: "Enter an amount" };
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, error: "Use digits only, e.g. 250 or 250.50" };
  }
  const [wholePart, fracPart = ""] = trimmed.split(".");
  if (fracPart.length > 7) {
    return { ok: false, error: "USDC supports at most 7 decimal places" };
  }
  const whole = BigInt(wholePart ?? "0");
  const frac = BigInt((fracPart || "").padEnd(7, "0"));
  const value = whole * ONE_USDC + frac;
  if (value <= 0n) return { ok: false, error: "Amount must be greater than zero" };
  return { ok: true, value };
}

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
