import { useState, type ReactNode } from "react";
import { Check, Copy, Info, ShieldAlert, TriangleAlert } from "lucide-react";

/** Shared editorial building blocks for the /docs publication. */

export function Lead({ children }: { children: ReactNode }) {
  return (
    <p className="font-display text-[clamp(1.22rem,1.8vw,1.45rem)] font-medium leading-[1.42] tracking-[-0.018em] text-[#153D32]">
      {children}
    </p>
  );
}

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id}>{children}</h2>;
}

export function H3({ id, children }: { id: string; children: ReactNode }) {
  return <h3 id={id}>{children}</h3>;
}

type CalloutKind = "note" | "warn" | "boundary";

const CALLOUT_STYLE: Record<CalloutKind, { wrap: string; icon: ReactNode; label: string }> = {
  note: {
    wrap: "border-[#B58C50]/50 bg-[#F7EFDF] text-[#153D32]",
    icon: <Info className="w-4 h-4 mt-0.5 text-[#8A6428]" aria-hidden="true" />,
    label: "Note",
  },
  warn: {
    wrap: "border-[#D8C39A] bg-[#FBF5E8] text-[#3D3220]",
    icon: <TriangleAlert className="w-4 h-4 mt-0.5 text-[#8A6428]" aria-hidden="true" />,
    label: "Caution",
  },
  boundary: {
    wrap: "border-[#C9D9CC] bg-[#EEF3EC] text-[#153D32]",
    icon: <ShieldAlert className="w-4 h-4 mt-0.5 text-[#27664F]" aria-hidden="true" />,
    label: "Trust boundary",
  },
};

export function Callout({
  kind = "note",
  title,
  children,
}: {
  kind?: CalloutKind;
  title?: string;
  children: ReactNode;
}) {
  const s = CALLOUT_STYLE[kind];
  return (
    <aside className={`not-prose my-6 flex gap-3 border-l-2 px-4 py-3.5 text-[13.5px] leading-[1.65] ${s.wrap}`}>
      {s.icon}
      <div className="min-w-0 space-y-1">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-70">{title ?? s.label}</p>
        <div className="space-y-1.5">{children}</div>
      </div>
    </aside>
  );
}

export function CodeBlock({
  code,
  lang = "bash",
  filename,
}: {
  code: string;
  lang?: string;
  filename?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <figure className="not-prose my-6 overflow-hidden border border-[#2E3B34] bg-[#1B2621]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-[#2E3B34] px-4 py-2">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#A9BBB0]">
          {filename ?? lang}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-[3px] px-1.5 py-0.5 font-mono text-[10.5px] text-[#C9D9CC] hover:bg-[#2A3A32] hover:text-[#FDFCFA] transition-colors cursor-pointer"
          aria-label="Copy code"
        >
          {copied ? <Check className="w-3 h-3" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre className="overflow-x-auto px-4 py-4 text-[12.5px] leading-[1.65] text-[#E7EEE8]">
        <code className="font-mono">{code}</code>
      </pre>
    </figure>
  );
}

export function DataTable({
  headers,
  rows,
  caption,
  dense = false,
}: {
  headers: string[];
  rows: ReactNode[][];
  caption?: string;
  dense?: boolean;
}) {
  return (
    <figure className="not-prose my-6">
      <div className="overflow-x-auto border border-[#DDE8DF] bg-[#FDFCFA]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="bg-[#F1F3EC]">
              {headers.map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="border-b border-[#DDE8DF] px-3.5 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#5F6A64] whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="align-top even:bg-[#FAF9F4]">
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={`border-t border-[#E7EBE1] px-3.5 text-[#2C352F] ${
                      dense ? "py-2" : "py-2.5"
                    } ${j === 0 ? "font-medium text-[#202923]" : ""}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <figcaption className="mt-2 text-[12px] text-[#66706A]">{caption}</figcaption>}
    </figure>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[0.86em] text-[#153D32]">{children}</code>;
}

export function StepList({ children }: { children: ReactNode }) {
  return <ol className="not-prose my-6 space-y-5">{children}</ol>;
}

export function Step({
  n,
  title,
  children,
  result,
}: {
  n: number;
  title: string;
  children: ReactNode;
  result?: string;
}) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-3 border-t border-[#DDE8DF] pt-4 first:border-t-0 first:pt-0">
      <span className="font-display text-[1.35rem] leading-none text-[#B58C50] tabular-nums" aria-hidden="true">
        {String(n).padStart(2, "0")}
      </span>
      <div className="min-w-0 space-y-1.5 text-[14.5px] leading-[1.68] text-[#2C352F]">
        <p className="font-semibold text-[#202923]">{title}</p>
        <div className="space-y-1.5">{children}</div>
        {result && (
          <p className="border-l-2 border-[#B58C50]/60 pl-3 text-[13px] text-[#4B544E]">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#8A6428]">Expected · </span>
            {result}
          </p>
        )}
      </div>
    </li>
  );
}

export function KeyFacts({ items }: { items: { k: string; v: ReactNode }[] }) {
  return (
    <dl className="not-prose my-6 grid grid-cols-1 gap-x-8 gap-y-3 border-y border-[#DDE8DF] py-4 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.k} className="min-w-0 space-y-0.5">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#66706A]">{it.k}</dt>
          <dd className="break-words text-[13.5px] text-[#202923]">{it.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="font-mono text-[0.86em] text-[#153D32] bg-[#EEF1EA] border border-[#E0E5D8] rounded-[3px] px-1 py-px break-all">
      {children}
    </code>
  );
}

export function Addr({ children }: { children: ReactNode }) {
  return (
    <code className="font-mono text-[11.5px] leading-[1.55] text-[#153D32] break-all">{children}</code>
  );
}
