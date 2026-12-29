import deployment from "../config/deployment.json";

/**
 * Verified asset registry for this Testnet deployment.
 *
 * Authorisation on-chain uses the SAC address (`sacAddress`); codes and names
 * are display metadata bound to the verified address. No FX or combined totals
 * exist anywhere — each asset is accounted for separately.
 */
export interface IssuerRiskMetadata {
  authRequired: boolean;
  authRevocable: boolean;
  authImmutable: boolean;
  clawbackEnabled: boolean;
  issuerControlled: boolean;
  note: string;
}

export interface AssetInfo {
  /** Registry key (e.g. "USDC"). Not used for authorisation. */
  assetId: string;
  code: string;
  name: string;
  issuer: string;
  sacAddress: string;
  network: string;
  decimals: number;
  fiatCurrency: string;
  enabled: boolean;
  explorerUrl?: string;
  issuerRiskMetadata: IssuerRiskMetadata;
}

const RAW_ASSETS = (deployment as { assets?: unknown }).assets;
const PARSED: AssetInfo[] = Array.isArray(RAW_ASSETS) ? (RAW_ASSETS as AssetInfo[]) : [];

export const ASSET_LIST: AssetInfo[] = PARSED;
export const ENABLED_ASSETS: AssetInfo[] = ASSET_LIST.filter((a) => a.enabled);

export function assetBySac(sac: string): AssetInfo | undefined {
  return ASSET_LIST.find((a) => a.sacAddress === sac);
}

export function assetByCode(code: string): AssetInfo | undefined {
  return ASSET_LIST.find((a) => a.code === code);
}

/** Fallback for an asset that is not in the registry (should not happen). */
export const UNKNOWN_ASSET: AssetInfo = {
  assetId: "UNKNOWN",
  code: "?",
  name: "Unknown asset",
  issuer: "",
  sacAddress: "",
  network: "testnet",
  decimals: 7,
  fiatCurrency: "",
  enabled: false,
  issuerRiskMetadata: {
    authRequired: false,
    authRevocable: false,
    authImmutable: false,
    clawbackEnabled: false,
    issuerControlled: false,
    note: "Asset not present in the verified registry.",
  },
};

/** Resolve an asset by SAC address; returns a labelled fallback if unknown. */
export function assetForSac(sac: string): AssetInfo {
  const known = assetBySac(sac);
  if (known) return known;
  return {
    ...UNKNOWN_ASSET,
    sacAddress: sac,
    assetId: sac,
    code: `${sac.slice(0, 4)}…${sac.slice(-4)}`,
  };
}

export function assetLabel(sac: string): string {
  return assetForSac(sac).code;
}

/** Format base units using the asset's verified decimals (BigInt math only). */
export function formatAssetAmount(
  asset: AssetInfo,
  baseUnits: bigint,
  opts?: { trimZeroCents?: boolean },
): string {
  const decimals = asset.decimals;
  const unit = 10n ** BigInt(decimals);
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const whole = abs / unit;
  const fracDigits = Math.min(2, decimals);
  const fracFull = (abs % unit).toString().padStart(decimals, "0");
  const frac = fracDigits > 0 ? fracFull.slice(0, fracDigits) : "";
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body =
    fracDigits === 0 || (opts?.trimZeroCents && frac === "00".slice(0, fracDigits))
      ? wholeStr
      : `${wholeStr}.${frac}`;
  return negative ? `-${body}` : body;
}

/** "250.00 EURC" — an amount is never shown without its asset code. */
export function formatAssetWithCode(asset: AssetInfo, baseUnits: bigint): string {
  return `${formatAssetAmount(asset, baseUnits)} ${asset.code}`;
}

export type ParseResult = { ok: true; value: bigint } | { ok: false; error: string };

/** Parse a decimal text amount into integer base units for the asset. */
export function parseAssetAmount(asset: AssetInfo, text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { ok: false, error: "Enter an amount" };
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, error: "Use digits only, e.g. 250 or 250.50" };
  }
  const [wholePart, fracPart = ""] = trimmed.split(".");
  if (fracPart.length > asset.decimals) {
    return {
      ok: false,
      error: `${asset.code} supports at most ${asset.decimals} decimal places`,
    };
  }
  const unit = 10n ** BigInt(asset.decimals);
  const whole = BigInt(wholePart ?? "0");
  const frac = BigInt((fracPart || "").padEnd(asset.decimals, "0") || "0");
  const value = whole * unit + frac;
  if (value <= 0n) return { ok: false, error: "Amount must be greater than zero" };
  return { ok: true, value };
}

/** Parse an integer base-unit amount (assumes 7 decimals) — legacy helper for plan metadata. */
export function parsePlanAmountUsdc(text: string): ParseResult {
  const usdc = assetByCode("USDC");
  return parseAssetAmount(
    usdc ?? { ...UNKNOWN_ASSET, code: "USDC", decimals: 7 },
    text,
  );
}
