import usdcLogo from "../../assets/usdc.svg";
import eurcLogo from "../../assets/eurc.svg";

/**
 * Official Circle token marks for the two approved settlement assets.
 * Unknown assets fall back to a plain monogram so no lookalike code is implied.
 */
export const ASSET_LOGOS: Record<string, string> = {
  USDC: usdcLogo,
  EURC: eurcLogo,
};

export function assetLogoFor(code: string): string | undefined {
  return ASSET_LOGOS[code];
}

export function AssetLogo({
  code,
  className = "h-6 w-6",
  fallbackClass = "bg-[#27664F] text-[#FDFCFA]",
}: {
  code: string;
  className?: string;
  fallbackClass?: string;
}) {
  const src = ASSET_LOGOS[code];
  if (!src) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-display text-[13px] font-semibold leading-none ${fallbackClass} ${className}`}
        aria-hidden="true"
      >
        {code.slice(0, 1)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={`${code} logo`}
      width={40}
      height={40}
      className={`shrink-0 ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
}
