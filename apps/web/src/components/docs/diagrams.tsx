import type { ReactNode } from "react";
import usdcLogo from "../../assets/usdc.svg";
import eurcLogo from "../../assets/eurc.svg";

/**
 * Original AMANA diagrams. Hand-authored SVG (no external assets), sized with a
 * fixed viewBox so they scale cleanly on every screen. Palette: forest, emerald,
 * ink, ivory, paper, sage, brass.
 */

const C = {
  forest: "#153D32",
  emerald: "#27664F",
  ink: "#202923",
  ivory: "#F7F6F0",
  paper: "#FDFCFA",
  sage: "#DDE8DF",
  brass: "#B58C50",
  muted: "#66706A",
  line: "#C9D3CA",
  deepLine: "#2E3B34",
};

const SANS = "'Manrope Variable', Manrope, system-ui, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, monospace";
const TITLE = "'Manrope Variable', Manrope, system-ui, sans-serif";

function Fig({
  label,
  children,
  viewBox = "0 0 920 300",
}: {
  label: string;
  children: ReactNode;
  viewBox?: string;
}) {
  return (
    <figure className="not-prose my-7 overflow-hidden border border-[#DDE8DF] bg-[#FDFCFA]">
      <svg role="img" aria-label={label} viewBox={viewBox} className="block h-auto w-full">
        <title>{label}</title>
        {children}
      </svg>
    </figure>
  );
}

function Arrow({ x1, x2, y, color = C.emerald, dashed = false }: { x1: number; x2: number; y: number; color?: string; dashed?: boolean }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2 - 7} y2={y} stroke={color} strokeWidth="1.4" strokeDasharray={dashed ? "4 4" : undefined} />
      <path d={`M${x2 - 8} ${y - 4} L${x2} ${y} L${x2 - 8} ${y + 4} Z`} fill={color} />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Hero / overview illustration: fund -> authorization -> execution -> paid */
/* -------------------------------------------------------------------------- */
export function FundFlowIllustration() {
  const stages = [
    { x: 24, title: "Community fund", sub: "Pooled under one mandate" },
    { x: 242, title: "Authorised signatories", sub: "Designated wallets approve" },
    { x: 460, title: "Soroban execution", sub: "Checks rules and threshold" },
    { x: 678, title: "Verified payment", sub: "Asset reaches recipient" },
  ];
  return (
    <Fig
      label="AMANA flow: community fund, authorised signatories, Soroban execution, verified payment"
      viewBox="0 0 900 250"
    >
      <rect x="0" y="0" width="900" height="250" fill={C.ivory} />
      {/* fine ledger grid */}
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={i} x1={0} y1={30 + i * 26} x2={900} y2={30 + i * 26} stroke={C.sage} strokeWidth="0.6" opacity="0.55" />
      ))}
      <text x="24" y="28" fontFamily={MONO} fontSize="11" letterSpacing="1.6" fill={C.muted}>
        ONE FUND · ONE RULE · ONE PUBLIC RECORD
      </text>

      {stages.map((s, i) => (
        <g key={s.title}>
          <rect x={s.x} y={66} width="196" height="112" fill={C.paper} stroke={i === 2 ? C.forest : C.line} strokeWidth={i === 2 ? "1.6" : "1"} />
          {/* stage mark */}
          {i === 0 && (
            <g>
              <rect x={s.x + 14} y={82} width="30" height="20" fill={C.sage} />
              <rect x={s.x + 19} y={77} width="20" height="7" fill="none" stroke={C.emerald} strokeWidth="1.1" />
              <line x1={s.x + 19} y1={92} x2={s.x + 39} y2={92} stroke={C.emerald} strokeWidth="1.1" />
            </g>
          )}
          {i === 1 && (
            <g>
              {[0, 1, 2].map((k) => (
                <g key={k}>
                  <circle cx={s.x + 22 + k * 13} cy={80} r="5" fill={k < 2 ? C.emerald : "none"} stroke={k < 2 ? C.emerald : C.muted} strokeWidth="1.1" />
                </g>
              ))}
              <text x={s.x + 60} y={84} fontFamily={MONO} fontSize="10.5" fill={C.muted}>2 of 3</text>
            </g>
          )}
          {i === 2 && (
            <g>
              <rect x={s.x + 14} y={76} width="26" height="26" fill="none" stroke={C.forest} strokeWidth="1.3" />
              <path d={`M${s.x + 20} 95 L${s.x + 27} 82 L${s.x + 34} 95`} fill="none" stroke={C.brass} strokeWidth="1.6" />
            </g>
          )}
          {i === 3 && (
            <g>
              <circle cx={s.x + 27} cy={89} r="12" fill="none" stroke={C.emerald} strokeWidth="1.3" />
              <path d={`M${s.x + 21} 89 l4 4 l8 -9`} fill="none" stroke={C.emerald} strokeWidth="1.6" />
            </g>
          )}
          <text x={s.x + 14} y={132} fontFamily={TITLE} fontSize="15.5" fontWeight="600" fill={C.ink}>
            {s.title}
          </text>
          <text x={s.x + 14} y={153} fontFamily={SANS} fontSize="11.5" fill={C.muted}>
            {s.sub}
          </text>
          <text x={s.x + 14} y={62} fontFamily={MONO} fontSize="10.5" letterSpacing="1.2" fill={C.brass}>
            {String(i + 1).padStart(2, "0")}
          </text>
        </g>
      ))}
      <Arrow x1={220} x2={242} y={122} />
      <Arrow x1={438} x2={460} y={122} />
      <Arrow x1={656} x2={678} y={122} />

      {/* refusal branch under execution */}
      <line x1="558" y1="178" x2="558" y2="210" stroke={C.muted} strokeWidth="1" strokeDasharray="3 3" />
      <path d="M554 206 L558 214 L562 206 Z" fill={C.muted} />
      <text x="558" y="232" textAnchor="middle" fontFamily={MONO} fontSize="10.5" fill={C.muted}>
        BELOW THRESHOLD → REFUSED · NO STATE CHANGE
      </text>
      <text x="24" y="232" fontFamily={SANS} fontSize="11.5" fill={C.muted}>
        Every step is a real Testnet action with a public hash.
      </text>
    </Fig>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. System architecture                                                     */
/* -------------------------------------------------------------------------- */
export function SystemArchitectureDiagram() {
  return (
    <Fig label="AMANA system architecture: user, frontend, wallet, Soroban contract, Stellar Asset Contract, recipient" viewBox="0 0 920 372">
      <rect x="0" y="0" width="920" height="372" fill={C.paper} />
      <text x="24" y="26" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={C.muted}>SYSTEM ARCHITECTURE</text>

      {/* main row */}
      {[
        { x: 24, w: 120, t: "User", s: ["Admin / signatory", "or public reader"] },
        { x: 188, w: 150, t: "Frontend (SPA)", s: ["React 19 · Vite", "reads + builds tx"] },
        { x: 382, w: 120, t: "Wallet", s: ["Stellar Wallets Kit", "signs in extension"] },
        { x: 546, w: 156, t: "amana_fund", s: ["Soroban contract", "rules + accounting"] },
        { x: 746, w: 150, t: "Asset SAC", s: ["USDC or EURC", "SEP-41 token"] },
      ].map((b, i) => (
        <g key={b.t}>
          <rect x={b.x} y={64} width={b.w} height={100} fill={i === 3 ? C.forest : C.ivory} stroke={i === 3 ? C.forest : C.line} strokeWidth="1" />
          <text x={b.x + 12} y={92} fontFamily={TITLE} fontSize="16" fontWeight="600" fill={i === 3 ? C.paper : C.ink}>
            {b.t}
          </text>
          <text x={b.x + 12} y={116} fontFamily={SANS} fontSize="11.5" fill={i === 3 ? C.sage : C.muted}>
            {b.s[0]}
          </text>
          <text x={b.x + 12} y={134} fontFamily={SANS} fontSize="11.5" fill={i === 3 ? C.sage : C.muted}>
            {b.s[1]}
          </text>
        </g>
      ))}
      <Arrow x1={144} x2={188} y={114} />
      <Arrow x1={338} x2={382} y={114} />
      <Arrow x1={502} x2={546} y={114} />
      <Arrow x1={702} x2={746} y={114} />

      {/* transfer to recipient */}
      <path d="M821 164 L821 196 L470 196 L470 228" fill="none" stroke={C.emerald} strokeWidth="1.3" />
      <path d="M466 222 L470 230 L474 222 Z" fill={C.emerald} />
      <text x="330" y="188" fontFamily={MONO} fontSize="10.5" fill={C.emerald}>
        SAC.transfer(contract → recipient) on execute
      </text>
      <rect x="330" y="230" width="280" height="54" fill={C.sage} stroke={C.emerald} strokeWidth="1" />
      <text x="346" y="254" fontFamily={TITLE} fontSize="16" fontWeight="600" fill={C.forest}>Recipient wallet</text>
      <text x="346" y="272" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Needs a trustline for that asset</text>

      {/* supporting services */}
      <rect x="24" y="230" width="264" height="108" fill={C.ivory} stroke={C.line} />
      <text x="38" y="252" fontFamily={MONO} fontSize="10.5" letterSpacing="1.2" fill={C.muted}>NETWORK SERVICES (READ + SUBMIT)</text>
      <text x="38" y="276" fontFamily={TITLE} fontSize="15" fontWeight="600" fill={C.ink}>Stellar RPC</text>
      <text x="38" y="294" fontFamily={SANS} fontSize="11.5" fill={C.muted}>simulate · sendTransaction · getTransaction</text>
      <text x="38" y="310" fontFamily={SANS} fontSize="11.5" fill={C.muted}>getEvents → activity trail</text>
      <text x="38" y="328" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Horizon: recipient trustline check</text>

      <text x="640" y="260" fontFamily={MONO} fontSize="10.5" fill={C.muted}>NO BACKEND · NO DATABASE</text>
      <text x="640" y="278" fontFamily={SANS} fontSize="11.5" fill={C.muted}>The browser talks to Stellar</text>
      <text x="640" y="294" fontFamily={SANS} fontSize="11.5" fill={C.muted}>directly. No server key can</text>
      <text x="640" y="310" fontFamily={SANS} fontSize="11.5" fill={C.muted}>bypass the contract rules.</text>
    </Fig>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Multi-asset architecture                                                */
/* -------------------------------------------------------------------------- */
export function MultiAssetDiagram() {
  return (
    <Fig label="Multi-asset architecture: one fund, immutable asset registry, independent USDC and EURC balances" viewBox="0 0 920 320">
      <rect x="0" y="0" width="920" height="320" fill={C.paper} />
      <text x="24" y="26" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={C.muted}>MULTI-ASSET ACCOUNTING</text>

      <rect x="24" y="70" width="190" height="160" fill={C.forest} />
      <text x="42" y="102" fontFamily={TITLE} fontSize="19" fontWeight="600" fill={C.paper}>One fund</text>
      <text x="42" y="126" fontFamily={SANS} fontSize="11" fill={C.sage}>amana_fund contract</text>
      <text x="42" y="146" fontFamily={SANS} fontSize="11" fill={C.sage}>Admin · 3 signatories</text>
      <text x="42" y="166" fontFamily={SANS} fontSize="11" fill={C.sage}>Threshold 2 of 3</text>
      <text x="42" y="196" fontFamily={MONO} fontSize="11" fill={C.brass}>ONE RULE FOR ALL</text>

      <Arrow x1={214} x2={266} y={112} />
      <Arrow x1={214} x2={266} y={188} />

      <rect x="266" y="58" width="176" height="184" fill={C.ivory} stroke={C.line} />
      <text x="282" y="86" fontFamily={TITLE} fontSize="16" fontWeight="600" fill={C.ink}>Asset registry</text>
      <text x="282" y="106" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Immutable allowlist fixed</text>
      <text x="282" y="121" fontFamily={SANS} fontSize="11.5" fill={C.muted}>at initialize. Keyed by</text>
      <text x="282" y="136" fontFamily={SANS} fontSize="11.5" fill={C.muted}>SAC address, not code.</text>
      <rect x="282" y="152" width="144" height="34" fill={C.paper} stroke={C.emerald} />
      <image href={usdcLogo} x="288" y="160" width="18" height="18" />
      <text x="312" y="173" fontFamily={MONO} fontSize="10.5" fill={C.emerald}>USDC · CBIELTK6…</text>
      <rect x="282" y="192" width="144" height="34" fill={C.paper} stroke={C.brass} />
      <image href={eurcLogo} x="288" y="200" width="18" height="18" />
      <text x="312" y="213" fontFamily={MONO} fontSize="10.5" fill="#8A6428">EURC · CCUUDM43…</text>

      {/* USDC lane */}
      <Arrow x1={442} x2={498} y={112} />
      <rect x="498" y="42" width="396" height="106" fill={C.ivory} stroke={C.line} />
      <text x="514" y="64" fontFamily={MONO} fontSize="11" letterSpacing="1" fill={C.emerald}>ASSET LANE · USDC</text>
      <image href={usdcLogo} x="514" y="72" width="18" height="18" />
      <text x="538" y="88" fontFamily={TITLE} fontSize="16" fontWeight="600" fill={C.ink}>USD Coin · 7 decimals</text>
      {["Deposited", "Reserved", "Available"].map((l, i) => (
        <g key={l}>
          <rect x={514 + i * 92} y={98} width="84" height="34" fill={C.paper} stroke={C.sage} />
          <text x={556 + i * 92} y={119} textAnchor="middle" fontFamily={MONO} fontSize="11" fill={C.ink}>{l}</text>
        </g>
      ))}
      <text x="806" y="106" fontFamily={MONO} fontSize="11" fill={C.muted}>demo</text>
      <text x="806" y="123" fontFamily={MONO} fontSize="11" fill={C.muted}>600·200·400</text>

      {/* EURC lane */}
      <Arrow x1={442} x2={498} y={190} />
      <rect x="498" y="172" width="396" height="106" fill={C.ivory} stroke={C.line} />
      <text x="514" y="194" fontFamily={MONO} fontSize="11" letterSpacing="1" fill="#8A6428">ASSET LANE · EURC</text>
      <image href={eurcLogo} x="514" y="202" width="18" height="18" />
      <text x="538" y="218" fontFamily={TITLE} fontSize="16" fontWeight="600" fill={C.ink}>Euro Coin · 7 decimals</text>
      {["Deposited", "Reserved", "Available"].map((l, i) => (
        <g key={l}>
          <rect x={514 + i * 92} y={228} width="84" height="34" fill={C.paper} stroke={C.sage} />
          <text x={556 + i * 92} y={249} textAnchor="middle" fontFamily={MONO} fontSize="11" fill={C.ink}>{l}</text>
        </g>
      ))}
      <text x="806" y="236" fontFamily={MONO} fontSize="11" fill={C.muted}>demo</text>
      <text x="806" y="253" fontFamily={MONO} fontSize="11" fill={C.muted}>0.4·0.2·0.2</text>

      <line x1="496" y1="150" x2="496" y2="288" stroke={C.brass} strokeWidth="1.2" strokeDasharray="4 4" />
      <text x="24" y="300" fontFamily={MONO} fontSize="10.5" fill={C.muted}>
        NO CONVERSION · NO NETTING · BALANCES ARE NEVER SUMMED ACROSS CURRENCIES
      </text>
    </Fig>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Authorization flow (2 of 3 demo)                                        */
/* -------------------------------------------------------------------------- */
export function AuthorizationFlowDiagram() {
  const node = (x: number, y: number, w: number, h: number, title: string, sub: string, fill = C.ivory, stroke = C.line, tc = C.ink) => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth="1.1" />
      <text x={x + 12} y={y + 24} fontFamily={TITLE} fontSize="15" fontWeight="600" fill={tc}>{title}</text>
      <text x={x + 12} y={y + 43} fontFamily={SANS} fontSize="11.5" fill={tc === C.paper ? C.sage : C.muted}>{sub}</text>
    </g>
  );
  return (
    <Fig label="Authorization flow for a 2-of-3 signatory rule, including the refused execution path" viewBox="0 0 920 340">
      <rect x="0" y="0" width="920" height="340" fill={C.paper} />
      <text x="24" y="26" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={C.muted}>AUTHORISATION · 2 OF 3 SIGNATORIES</text>

      {/* top row */}
      {node(24, 56, 188, 62, "Request created", "Admin signs · amount reserved")}
      <Arrow x1={212} x2={242} y={87} />
      {node(242, 56, 188, 62, "Signatory A approves", "Wallet signature · 1 of 2", C.sage, C.emerald, C.forest)}
      <Arrow x1={430} x2={460} y={87} />
      {node(460, 56, 188, 62, "Signatory B approves", "Wallet signature · 2 of 2", C.sage, C.emerald, C.forest)}
      <Arrow x1={648} x2={678} y={87} />
      {node(678, 56, 216, 62, "Threshold satisfied", "Contract now allows execution", C.forest, C.forest, C.paper)}

      {/* second row: refused early */}
      <line x1="336" y1="118" x2="336" y2="178" stroke={C.muted} strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M332 174 L336 182 L340 174 Z" fill={C.muted} />
      <rect x="242" y="182" width="300" height="64" fill={C.ivory} stroke={C.muted} strokeDasharray="4 3" />
      <text x="256" y="207" fontFamily={TITLE} fontSize="15" fontWeight="600" fill={C.ink}>Execute at 1 of 2 → refused</text>
      <text x="256" y="226" fontFamily={MONO} fontSize="11" fill={C.emerald}>ThresholdNotMet · simulation only</text>
      <text x="256" y="240" fontFamily={SANS} fontSize="11" fill={C.muted}>No transaction, no state change, funds stay reserved</text>

      {/* bottom row: executed */}
      <line x1="786" y1="118" x2="786" y2="182" stroke={C.emerald} strokeWidth="1.3" />
      <path d="M782 178 L786 186 L790 178 Z" fill={C.emerald} />
      <rect x="560" y="186" width="334" height="84" fill={C.forest} />
      <text x="578" y="214" fontFamily={TITLE} fontSize="17" fontWeight="600" fill={C.paper}>SAC.transfer(contract → recipient)</text>
      <text x="578" y="235" fontFamily={SANS} fontSize="11" fill={C.sage}>Anyone may submit execute_disbursement(id).</text>
      <text x="578" y="252" fontFamily={SANS} fontSize="11" fill={C.sage}>The executor cannot change asset, recipient or amount.</text>
      <text x="578" y="273" fontFamily={MONO} fontSize="11" fill={C.brass}>STATUS: PAID · REPLAY REFUSED</text>

      <text x="24" y="326" fontFamily={SANS} fontSize="11.5" fill={C.muted}>
        The same 2-of-3 rule applies to USDC and EURC requests. A wallet signature proves control of that account — not lawful committee membership.
      </text>
    </Fig>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Disbursement lifecycle                                                  */
/* -------------------------------------------------------------------------- */
export function LifecycleDiagram() {
  const box = (x: number, y: number, w: number, h: number, title: string, sub: string[], fill = C.ivory, stroke = C.line, tc = C.ink) => (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth="1.1" />
      <text x={x + 12} y={y + 23} fontFamily={TITLE} fontSize="15.5" fontWeight="600" fill={tc}>{title}</text>
      {sub.map((l, i) => (
        <text key={i} x={x + 12} y={y + 43 + i * 15} fontFamily={SANS} fontSize="11.5" fill={tc === C.paper ? C.sage : C.muted}>{l}</text>
      ))}
    </g>
  );
  return (
    <Fig label="Disbursement lifecycle: draft, pending, ready, paid, cancelled and refused execution paths" viewBox="0 0 920 320">
      <rect x="0" y="0" width="920" height="320" fill={C.paper} />
      <text x="24" y="26" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={C.muted}>DISBURSEMENT LIFECYCLE · DRAFT → PENDING → PAID</text>

      {/* user-level draft outside chain */}
      <rect x="24" y="64" width="150" height="84" fill={C.paper} stroke={C.muted} strokeDasharray="4 3" />
      <text x="36" y="88" fontFamily={TITLE} fontSize="15" fontWeight="600" fill={C.ink}>Draft</text>
      <text x="36" y="107" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Form in the browser.</text>
      <text x="36" y="121" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Not on-chain, no reserve.</text>
      <Arrow x1={174} x2={212} y={106} color={C.muted} dashed />

      {box(212, 64, 160, 84, "Pending", ["On-chain request.", "Amount reserved in", "its own asset only."], C.sage, C.emerald, C.forest)}
      <Arrow x1={372} x2={414} y={106} />
      {box(414, 64, 160, 84, "Ready to execute", ["Still Pending,", "threshold met.", "Anyone can execute."], C.ivory, C.emerald)}
      <Arrow x1={574} x2={616} y={106} />
      {box(616, 64, 280, 84, "Paid (terminal)", ["SAC.transfer(contract → recipient).", "TotalPaid(asset) += amount.", "Replay refused: NotPending."], C.forest, C.forest, C.paper)}

      {/* cancel branch */}
      <line x1="292" y1="148" x2="292" y2="196" stroke={C.muted} strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M288 192 L292 200 L296 192 Z" fill={C.muted} />
      <text x="300" y="166" fontFamily={MONO} fontSize="9.5" fill={C.muted}>admin cancels</text>
      {box(212, 200, 190, 74, "Cancelled (terminal)", ["Reserved(asset) −= amount.", "No money moves."], C.ivory, C.muted)}
      {/* refused execution branch */}
      <line x1="494" y1="148" x2="494" y2="196" stroke={C.muted} strokeWidth="1.2" strokeDasharray="3 3" />
      <path d="M490 192 L494 200 L498 192 Z" fill={C.muted} />
      {box(418, 200, 296, 74, "Refused · stays Pending", ["ThresholdNotMet, or transfer reverts atomically", "(missing trustline / deauthorised recipient)."], C.ivory, C.muted)}

      <text x="742" y="222" fontFamily={MONO} fontSize="10.5" fill={C.emerald}>STATUS IS CONTRACT STATE</text>
      <text x="742" y="242" fontFamily={SANS} fontSize="11.5" fill={C.muted}>Only the contract moves a</text>
      <text x="742" y="258" fontFamily={SANS} fontSize="11.5" fill={C.muted}>request to Paid. The UI</text>
      <text x="742" y="274" fontFamily={SANS} fontSize="11.5" fill={C.muted}>never invents a status.</text>
      <text x="24" y="300" fontFamily={SANS} fontSize="11.5" fill={C.muted}>
        Status is contract state: Pending = 0, Paid = 1, Cancelled = 2. Failed execution never marks a request paid.
      </text>
    </Fig>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Data architecture                                                       */
/* -------------------------------------------------------------------------- */
export function DataArchitectureDiagram() {
  const col = (x: number, title: string, kicker: string, items: string[], fill = C.paper, tc = C.ink) => (
    <g>
      <rect x={x} y={60} width="204" height="212" fill={fill} stroke={C.line} strokeWidth="1.1" />
      <text x={x + 14} y={84} fontFamily={MONO} fontSize="10.5" letterSpacing="1.2" fill={tc === C.paper ? C.brass : C.emerald}>{kicker}</text>
      <text x={x + 14} y={110} fontFamily={TITLE} fontSize="17" fontWeight="600" fill={tc}>{title}</text>
      {items.map((it, i) => (
        <text key={i} x={x + 14} y={138 + i * 20} fontFamily={SANS} fontSize="11.5" fill={tc === C.paper ? C.sage : C.muted}>{it}</text>
      ))}
    </g>
  );
  return (
    <Fig label="Data architecture: what lives on-chain, off-chain, in the wallet and in the frontend" viewBox="0 0 920 300">
      <rect x="0" y="0" width="920" height="300" fill={C.ivory} />
      <text x="24" y="30" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={C.muted}>DATA BOUNDARIES</text>
      {col(24, "On-chain (public)", "AUTHORITATIVE · PERMANENT", ["Fund config + asset allowlist", "Disbursement records", "Approvals by signatory", "Per-asset totals + reserves", "SAC balances + transfers", "Events + transaction hashes"], C.forest, C.paper)}
      {col(248, "Off-chain config", "DESCRIPTIVE ONLY", ["Fund and project names", "Signatory display labels", "Allocation plan (USDC)", "Category descriptions", "Never blocks a payment"])}
      {col(472, "Browser wallet", "KEYS NEVER LEAVE IT", ["Private keys stay local", "Shows exact tx to sign", "Signs auth entries", "App never sees secrets"])}
      {col(696, "Frontend", "READS + SIMULATES", ["Queries Stellar RPC", "Builds and submits tx", "Rebuilds activity trail", "CSV export + print", "No database, no server"])}
      <line x1="228" y1="166" x2="248" y2="166" stroke={C.line} />
      <line x1="452" y1="166" x2="472" y2="166" stroke={C.line} />
      <line x1="676" y1="166" x2="696" y2="166" stroke={C.line} />
      <text x="24" y="290" fontFamily={MONO} fontSize="10.5" fill={C.muted}>
        PUBLIC: amounts, addresses, approvals, hashes, balances. NOT ON-CHAIN: legal names, documents, private meetings.
      </text>
    </Fig>
  );
}
