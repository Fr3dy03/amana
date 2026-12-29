/**
 * Documentation navigation model. Kept separate from the application code so
 * the /docs publication can be read, searched and maintained on its own.
 */

export type DocGroup = "Start here" | "How Amana works" | "Try it" | "Build";

export interface DocHeading {
  id: string;
  title: string;
}

export interface DocMeta {
  slug: string; // "" = overview
  path: string;
  title: string;
  navTitle: string;
  group: DocGroup;
  summary: string;
  headings: DocHeading[];
  keywords: string[];
}

export const DOC_GROUPS: DocGroup[] = ["Start here", "How Amana works", "Try it", "Build"];

export const DOCS: DocMeta[] = [
  {
    slug: "",
    path: "/docs",
    title: "Amana Documentation",
    navTitle: "Overview",
    group: "Start here",
    summary:
      "A fund should only move when its rules are satisfied. How Amana connects community funding decisions with authorised, verifiable payments across USDC and EURC on Stellar.",
    headings: [
      { id: "what-amana-is", title: "What Amana is" },
      { id: "the-rule", title: "The rule the fund enforces" },
      { id: "where-to-go", title: "Explore the documentation" },
    ],
    keywords: ["overview", "introduction", "amana", "start", "fund"],
  },
  {
    slug: "understand",
    path: "/docs/understand",
    title: "Understand Amana",
    navTitle: "Understand Amana",
    group: "Start here",
    summary:
      "Community funds. Accountable decisions. Verifiable payments. What Amana does, who it is for and what is live today.",
    headings: [
      { id: "purpose", title: "Product purpose" },
      { id: "users", title: "Who uses Amana" },
      { id: "capabilities", title: "Core functionality" },
      { id: "different", title: "What is different" },
      { id: "assets", title: "Supported settlement assets" },
      { id: "status", title: "Current Testnet status" },
    ],
    keywords: ["product", "users", "purpose", "capabilities", "usdc", "eurc", "status"],
  },
  {
    slug: "why",
    path: "/docs/why",
    title: "Why Amana exists",
    navTitle: "Why Amana exists",
    group: "Start here",
    summary:
      "A financial decision should not end at a meeting. The gap between recording an approval and enforcing its financial requirements.",
    headings: [
      { id: "meeting", title: "The meeting is not the payment" },
      { id: "recorded-vs-enforced", title: "Recorded is not enforced" },
      { id: "gap", title: "The gap Amana closes" },
      { id: "no-claims", title: "What Amana does not allege" },
    ],
    keywords: ["problem", "governance", "approval", "minutes", "enforcement"],
  },
  {
    slug: "payment-flow",
    path: "/docs/payment-flow",
    title: "How a payment flows",
    navTitle: "How a payment flows",
    group: "How Amana works",
    summary:
      "From an administrator's request to a confirmed token transfer: the eight stages of an Amana disbursement, mapped to the live contract.",
    headings: [
      { id: "flow-diagram", title: "The flow at a glance" },
      { id: "stages", title: "The eight stages" },
      { id: "what-changes", title: "What changes on-chain" },
      { id: "failure", title: "When a step fails" },
    ],
    keywords: ["payment", "flow", "disbursement", "create", "approve", "execute", "settlement"],
  },
  {
    slug: "authorization",
    path: "/docs/authorization",
    title: "How authorization works",
    navTitle: "Authorization",
    group: "How Amana works",
    summary:
      "Approval is more than a status. Designated signatories, wallet signatures, thresholds, immutability and what Soroban can and cannot prove.",
    headings: [
      { id: "model", title: "The authorization model" },
      { id: "two-of-three", title: "A 2-of-3 approval, step by step" },
      { id: "prevented", title: "What the contract prevents" },
      { id: "cannot-prove", title: "What a contract cannot prove" },
      { id: "immutability", title: "Request immutability" },
    ],
    keywords: ["authorization", "signatories", "threshold", "wallet", "signature", "2 of 3", "auth"],
  },
  {
    slug: "multi-asset",
    path: "/docs/multi-asset",
    title: "Multi-stablecoin settlement",
    navTitle: "Multi-stablecoin settlement",
    group: "How Amana works",
    summary:
      "One fund. Multiple currencies. USDC and EURC inside one governed fund, with independent balances, reservations and totals.",
    headings: [
      { id: "why-multiple", title: "Why more than one stablecoin" },
      { id: "accounts", title: "Two asset lanes, one fund" },
      { id: "registry", title: "The asset registry" },
      { id: "sacs", title: "Stellar Asset Contracts" },
      { id: "no-cross", title: "Why EURC cannot spend USDC" },
      { id: "shared-rule", title: "One authorization framework" },
      { id: "conversion", title: "No conversion or combined totals" },
      { id: "supported", title: "Supported and not supported" },
    ],
    keywords: ["usdc", "eurc", "multi-asset", "registry", "sac", "balances", "currencies", "stablecoin"],
  },
  {
    slug: "stellar",
    path: "/docs/stellar",
    title: "Built on Stellar",
    navTitle: "Built on Stellar",
    group: "How Amana works",
    summary:
      "Built on Stellar. Designed for accountability. What each Stellar capability does inside Amana — and nothing more.",
    headings: [
      { id: "transfers", title: "Asset transfers" },
      { id: "soroban", title: "Soroban smart contracts" },
      { id: "sac", title: "Stellar Asset Contracts" },
      { id: "auth", title: "Contract authorization" },
      { id: "events", title: "Transaction events" },
      { id: "verification", title: "Independent verification" },
      { id: "not-claimed", title: "What is not claimed" },
    ],
    keywords: ["stellar", "soroban", "sac", "rpc", "events", "horizon", "sep-41"],
  },
  {
    slug: "verify-payment",
    path: "/docs/verify-payment",
    title: "How anyone can verify a payment",
    navTitle: "Verify a payment",
    group: "How Amana works",
    summary:
      "Don't just trust the record. Verify the transaction. How reviewers inspect hashes, contract state, asset contracts, recipients and events.",
    headings: [
      { id: "evidence", title: "Three kinds of evidence" },
      { id: "checklist", title: "What to inspect" },
      { id: "live-example", title: "A live example" },
      { id: "limits", title: "What a transaction proves — and what it does not" },
    ],
    keywords: ["verify", "transaction", "hash", "explorer", "evidence", "proof"],
  },
  {
    slug: "privacy",
    path: "/docs/privacy",
    title: "What stays private",
    navTitle: "What stays private",
    group: "How Amana works",
    summary:
      "Which data is on a public ledger, which stays off-chain, and why private details should never be written into public records.",
    headings: [
      { id: "onchain", title: "What is public on-chain" },
      { id: "offchain", title: "What stays off-chain" },
      { id: "wallet", title: "What stays in the wallet" },
      { id: "guidance", title: "Handling sensitive data" },
    ],
    keywords: ["privacy", "public", "on-chain", "off-chain", "data", "sensitive"],
  },
  {
    slug: "testnet",
    path: "/docs/testnet",
    title: "Try Amana on Testnet",
    navTitle: "Try Amana on Testnet",
    group: "Try it",
    summary:
      "A step-by-step guide to the live Testnet fund: connect a wallet, inspect balances, create a request, approve, attempt a refused execution and verify the payment.",
    headings: [
      { id: "before", title: "Before you start" },
      { id: "steps", title: "The walkthrough" },
      { id: "obtain-assets", title: "Getting Testnet USDC and EURC" },
      { id: "roles", title: "Which wallet can do what" },
      { id: "trouble", title: "If something fails" },
    ],
    keywords: ["testnet", "try", "wallet", "freighter", "xbull", "demo", "usdc", "eurc", "guide", "faucet"],
  },
  {
    slug: "developers",
    path: "/docs/developers",
    title: "For developers",
    navTitle: "For developers",
    group: "Build",
    summary:
      "Repository overview, toolchain, installation, contract interfaces, authorization, events, tests and deployment — from the actual codebase.",
    headings: [
      { id: "repo", title: "Repository overview" },
      { id: "architecture", title: "Architecture" },
      { id: "toolchain", title: "Required toolchain and SDKs" },
      { id: "install", title: "Install and run locally" },
      { id: "env", title: "Configuration" },
      { id: "contract", title: "Contract build and test" },
      { id: "deploy", title: "Testnet deployment" },
      { id: "methods", title: "Contract interface" },
      { id: "authorization", title: "Authorization rules" },
      { id: "events", title: "Events" },
      { id: "errors", title: "Errors" },
      { id: "integration", title: "Integration example" },
    ],
    keywords: ["developers", "code", "install", "build", "test", "rust", "soroban", "sdk", "cli", "api", "contract methods", "events"],
  },
  {
    slug: "status",
    path: "/docs/status",
    title: "What works today",
    navTitle: "What works today",
    group: "Build",
    summary:
      "Implemented and verified, implemented but not network-verified, preview-only, planned, and known limitations — without overstating maturity.",
    headings: [
      { id: "verified", title: "Implemented and verified" },
      { id: "not-verified", title: "Implemented but not verified in a browser wallet" },
      { id: "preview", title: "Preview-only" },
      { id: "planned", title: "Planned" },
      { id: "limitations", title: "Known limitations" },
    ],
    keywords: ["status", "verified", "limitations", "roadmap", "planned", "tests"],
  },
];

export function docBySlug(slug: string): DocMeta | undefined {
  return DOCS.find((d) => d.slug === slug);
}

export function docByPath(pathname: string): DocMeta | undefined {
  return DOCS.find((d) => d.path === pathname);
}

export interface SearchHit {
  path: string;
  page: string;
  heading?: string;
  hash?: string;
  context: string;
}

export function searchDocs(query: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const d of DOCS) {
    const pageMatch =
      d.title.toLowerCase().includes(q) ||
      d.summary.toLowerCase().includes(q) ||
      d.keywords.some((k) => k.includes(q));
    if (pageMatch) {
      hits.push({ path: d.path, page: d.navTitle, context: d.summary });
    }
    for (const h of d.headings) {
      if (h.title.toLowerCase().includes(q)) {
        hits.push({
          path: `${d.path === "/docs" ? "/docs" : d.path}#${h.id}`,
          page: d.navTitle,
          heading: h.title,
          hash: h.id,
          context: d.navTitle,
        });
      }
    }
  }
  return hits.slice(0, 12);
}
