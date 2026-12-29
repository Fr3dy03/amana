import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { explorerAccount, explorerTx, shortAddr, shortHash } from "../../services/format";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "brass" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  busy?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#202923] text-[#FDFCFA] border border-[#202923] hover:bg-[#2A352F] active:bg-[#000000] disabled:bg-[#98A39C] disabled:border-[#98A39C]",
  secondary:
    "bg-[#FDFCFA] text-[#202923] border border-[#C9D3CA] hover:bg-[#EDEAE0] hover:border-[#202923] disabled:opacity-50",
  ghost: "bg-transparent text-[#202923] border border-transparent hover:bg-[#EDEAE0] disabled:opacity-50",
  brass:
    "bg-[#27664F] text-[#FDFCFA] border border-[#27664F] hover:bg-[#0A5F65] disabled:opacity-50",
  danger:
    "bg-[#FDFCFA] text-[#153D32] border border-[#E3C9B8] hover:bg-[#DDE8DF] hover:border-[#27664F] disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-3.5 py-1.5 text-[13px] min-h-[34px]",
  md: "px-5 py-2.5 text-[14px] min-h-[42px]",
  lg: "px-6 py-3 text-[15px] min-h-[48px]",
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  busy = false,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-[5px] whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Form controls
// ---------------------------------------------------------------------------

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-[#202923]">
        {children}
      </label>
      {hint && <span className="text-[12px] text-[#66706A]">{hint}</span>}
    </div>
  );
}

export const INPUT_CLASSES =
  "w-full px-3.5 py-2.5 text-[14px] text-[#202923] bg-[#FDFCFA] border border-[#C9D3CA] rounded-[5px] placeholder:text-[#9AA0A6] transition-colors focus:border-[#202923]";

export const MONO_INPUT_CLASSES = `${INPUT_CLASSES} font-mono text-[13px]`;

// ---------------------------------------------------------------------------
// Clipboard & explorer links
// ---------------------------------------------------------------------------

export function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label ?? "Copy to clipboard"}
      title={label ?? "Copy to clipboard"}
      className="inline-flex items-center gap-1 text-[#4B544E] hover:text-[#202923] transition-colors cursor-pointer"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-[#27664F]" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span className="text-[12px] font-medium">{copied ? "Copied" : (label ? "" : "Copy")}</span>
    </button>
  );
}

/** Validated Stellar Expert transaction link. */
export function TxHashLink({ hash, label }: { hash: string | null | undefined; label?: string }) {
  if (!hash) return <span className="text-[12px] text-[#66706A]">No on-chain hash</span>;
  return (
    <a
      href={explorerTx(hash)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-mono text-[12px] text-[#27664F] hover:text-[#153D32] underline underline-offset-2"
    >
      {label ?? shortHash(hash)}
      <ExternalLink className="w-3 h-3" aria-hidden="true" />
    </a>
  );
}

export function AddrLink({
  address,
  chars = 4,
}: {
  address: string;
  chars?: number;
}) {
  if (!address) return <span className="text-[#66706A]">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0">
      <a
        href={explorerAccount(address)}
        target="_blank"
        rel="noreferrer"
        title={address}
        className="font-mono text-[12px] text-[#27664F] hover:text-[#153D32] underline underline-offset-2 truncate"
      >
        {shortAddr(address, chars)}
      </a>
      <CopyButton text={address} label="Copy address" />
    </span>
  );
}
