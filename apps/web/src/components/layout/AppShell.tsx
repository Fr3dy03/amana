import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  LayoutDashboard,
  Landmark,
  ListChecks,
  LogOut,
  Menu,
  PieChart,
  Settings2,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo, StellarMark } from "../ui/brand";
import { Button } from "../ui/controls";
import { useWallet } from "../../services/wallet";
import { roleFor, useChainData } from "../../hooks/useChainData";
import { shortAddr } from "../../services/format";
import { ACTIVE_FUND_SHORT, IS_LOCAL_FUND } from "../../services/config";
import { isDevSignerActive } from "../../services/devSigner";

interface NavItem {
  label: string;
  to: string;
  Icon: typeof LayoutDashboard;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    to: "/dashboard",
    Icon: LayoutDashboard,
    match: (p) => p === "/dashboard" || p === "/dashboard/",
  },
  {
    label: "Fund",
    to: "/fund",
    Icon: Landmark,
    match: (p) => p === "/fund" || (p.startsWith("/fund/") && !p.startsWith("/fund/setup")),
  },
  {
    label: "Fund setup",
    to: "/fund/setup",
    Icon: Settings2,
    match: (p) => p.startsWith("/fund/setup"),
  },
  {
    label: "Allocations",
    to: "/allocations",
    Icon: PieChart,
    match: (p) => p.startsWith("/allocations"),
  },
  {
    label: "Requests",
    to: "/disbursements",
    Icon: ArrowLeftRight,
    match: (p) => p.startsWith("/disbursements"),
  },
  { label: "Activity", to: "/activity", Icon: ListChecks, match: (p) => p.startsWith("/activity") },
  {
    label: "Public verification",
    to: "/verify",
    Icon: ShieldCheck,
    match: (p) => p.startsWith("/verify"),
  },
  { label: "Guide", to: "/guide", Icon: BookOpen, match: (p) => p.startsWith("/guide") },
];

function WalletBlock() {
  const wallet = useWallet();
  const { fund } = useChainData();
  const role = roleFor(wallet.address, fund);
  const roleLabel =
    role.kind === "admin"
      ? "Administrator"
      : role.kind === "signatory"
        ? `Signatory ${String.fromCharCode(65 + role.index)}`
        : "Observer";

  if (!wallet.address) {
    return (
      <div className="space-y-2 px-1">
        <Button
          size="sm"
          className="w-full"
          onClick={() => void wallet.connect()}
          busy={wallet.connecting}
        >
          <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
          Connect wallet
        </Button>
        {wallet.error && (
          <p
            role="alert"
            className="rounded-[6px] border border-[#E9DCC2] bg-[#F7EFDF] px-2.5 py-2 text-[11.5px] leading-snug text-[#8A6428]"
          >
            {wallet.error}
          </p>
        )}
        <p className="text-[11.5px] leading-snug text-[#66706A]">
          Connect a wallet to approve or request.{" "}
          <Link
            to="/guide#wallet"
            className="font-semibold text-[#27664F] underline underline-offset-2 hover:text-[#153D32]"
          >
            Need a wallet?
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 px-1">
      <div className="min-w-0">
        <p className="font-mono text-[12px] text-[#202923] truncate">
          {shortAddr(wallet.address, 5)}
        </p>
        <p className="text-[11.5px] text-[#4B544E] truncate">
          {isDevSignerActive() ? "Local test key (dev) · Testnet" : `${roleLabel} · Testnet`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void wallet.disconnect()}
        aria-label="Disconnect wallet"
        title="Disconnect wallet"
        className="p-1.5 rounded-[6px] text-[#4B544E] hover:text-[#202923] hover:bg-[#EDEAE0] cursor-pointer"
      >
        <LogOut className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Shown above page content when the connected wallet is on another network. */
function NetworkBanner() {
  const wallet = useWallet();
  if (!wallet.address || wallet.networkOk) return null;
  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-2.5 rounded-[8px] border border-[#E3C9B8] bg-[#F7EFDF] px-4 py-3 text-[13px] leading-[1.5] text-[#8A6428]"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold">Your wallet is on a different network.</strong> Switch it
        to Stellar Testnet — approving, requesting and depositing can only be signed on Testnet.
      </span>
    </div>
  );
}

export interface AppShellProps {
  title: string;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ title, breadcrumb, actions, children }: AppShellProps) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FDFCFA] border-r border-[#DDE8DF]">
      <div className="px-5 pt-5 pb-4 border-b border-[#E7E3D6] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" aria-label="Return to Amana landing page">
            <BrandLogo tone="dark" size="sm" />
          </Link>
          <button
            type="button"
            className="lg:hidden p-1.5 text-[#4B544E] hover:text-[#202923] cursor-pointer"
            aria-label="Close workspace navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-3.5 py-2.5 bg-[#EDEAE0] border border-[#DDE8DF] rounded-[8px] space-y-0.5">
          <p className="text-[11px] font-medium text-[#4B544E]">Active fund</p>
          <p className="text-[13px] font-semibold text-[#202923] truncate">{ACTIVE_FUND_SHORT}</p>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ label, to, Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setDrawerOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-[7px] text-[13.5px] transition-colors whitespace-nowrap ${
                active
                  ? "bg-[#DDE8DF] text-[#27664F] font-semibold"
                  : "text-[#3A453F] hover:bg-[#F7F6F0] hover:text-[#202923] font-medium"
              }`}
            >
              <Icon
                className={`w-[16px] h-[16px] shrink-0 ${active ? "text-[#27664F]" : "text-[#66706A]"}`}
                strokeWidth={active ? 2 : 1.7}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-3.5 py-4 border-t border-[#E7E3D6] space-y-3">
        <div className="px-2.5 py-1.5 flex items-center gap-2 text-[11.5px] font-medium text-[#4B544E]">
          <StellarMark className="w-3.5 h-3.5 text-[#27664F]" />
          <span>Live on Stellar Testnet</span>
        </div>
        <WalletBlock />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F6F0] text-[#202923]">
      <aside className="hidden lg:block w-[244px] shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div
            className="fixed inset-0 bg-[#202923]/40 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-[62px] bg-[#FDFCFA]/95 backdrop-blur-md border-b border-[#DDE8DF] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-[#202923] hover:bg-[#EDEAE0] rounded-[7px] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 truncate text-[13.5px] text-[#4B544E]">
              {breadcrumb ?? <span className="font-medium text-[#202923]">{title}</span>}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-block text-[12px] text-[#4B544E] whitespace-nowrap">
              Stellar Testnet
            </span>
            {IS_LOCAL_FUND && (
              <span
                className="hidden sm:inline-block rounded-full border border-[#E9DCC2] bg-[#F7EFDF] px-2 py-0.5 text-[11px] font-semibold text-[#8A6428] whitespace-nowrap"
                title="This browser is pointed at a fund you deployed from the app. Switch back on the Fund setup page."
              >
                Local fund
              </span>
            )}
            {actions}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
          <NetworkBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
