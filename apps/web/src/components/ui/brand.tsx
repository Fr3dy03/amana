interface BrandLogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md";
  showMark?: boolean;
}

/**
 * Amana wordmark with a geometric aperture mark punctuated in signal vermilion.
 */
export function BrandLogo({ tone = "dark", size = "md", showMark = true }: BrandLogoProps) {
  const boxFill = tone === "light" ? "#FDFCFA" : "#202923";
  const strokeColor = tone === "light" ? "#202923" : "#FDFCFA";
  const dotFill = "#27664F";
  const textColor = tone === "light" ? "text-[#FDFCFA]" : "text-[#202923]";
  const iconSize = size === "sm" ? 22 : 26;
  const textClass = size === "sm" ? "text-[18px]" : "text-[21px]";

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      {showMark && (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect x="2" y="2" width="24" height="24" rx="4" fill={boxFill} />
          <path
            d="M8.5 19.5L14 8.5L19.5 19.5"
            stroke={strokeColor}
            strokeWidth="2.4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <rect x="12" y="16" width="4" height="4" fill={dotFill} />
        </svg>
      )}
      <span className={`font-display font-bold tracking-[-0.04em] leading-none ${textClass} ${textColor}`}>
        Amana
      </span>
    </span>
  );
}

/** Crisp inline vector marks for Stellar + USDC. Zero external image dependencies. */
export function StellarMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M19.86 5.44 4.14 13.43A8 8 0 0 1 15.88 4.95l-2.01 1.02A6.2 6.2 0 0 0 5.95 11.1L19.86 4.02v1.42Z"
        fill="currentColor"
      />
      <path
        d="M4.14 18.56 19.86 10.57a8 8 0 0 1-11.74 8.48l2.01-1.02a6.2 6.2 0 0 0 7.92-5.13L4.14 19.98v-1.42Z"
        fill="currentColor"
      />
      <path
        d="M21.2 7.2 3.4 16.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.32"
      />
    </svg>
  );
}

export function UsdcMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="11" fill="#2775CA" />
      <path d="M12 6.2v11.6" stroke="#FDFCFA" strokeWidth="1.45" strokeLinecap="round" />
      <path
        d="M14.35 9.35c0-1.15-1.02-1.85-2.35-1.85-1.35 0-2.3.7-2.3 1.72 0 1.08.85 1.48 2.38 1.82 1.6.36 2.47.82 2.47 2.02 0 1.2-.98 1.98-2.55 1.98-1.52 0-2.53-.75-2.62-1.92"
        stroke="#FDFCFA"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M8.75 5.45A7.2 7.2 0 0 0 5 12a7.2 7.2 0 0 0 3.75 6.55"
        stroke="#FDFCFA"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M15.25 5.45A7.2 7.2 0 0 1 19 12a7.2 7.2 0 0 1-3.75 6.55"
        stroke="#FDFCFA"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.92"
      />
    </svg>
  );
}
