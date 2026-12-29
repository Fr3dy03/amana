import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ExternalLink,
  Menu,
  Search,
  X,
} from "lucide-react";
import { BrandLogo } from "../components/ui/brand";
import { DeployedContractsBar } from "../components/docs/DeployedContracts";
import { DOCS, DOC_GROUPS, searchDocs, type DocMeta } from "./nav";
import type { SearchHit } from "./nav";

function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string>(ids[0] ?? "");
  useEffect(() => {
    if (ids.length === 0) return;
    const onScroll = () => {
      let current = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 140) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return active;
}

function SidebarNav({ currentPath, onNavigate }: { currentPath: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Documentation sections" className="space-y-7">
      {DOC_GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#66706A]">
            {group}
          </p>
          <ul className="space-y-0.5 border-l border-[#DDE8DF]">
            {DOCS.filter((d) => d.group === group).map((d) => {
              const active = d.path === currentPath;
              return (
                <li key={d.path}>
                  <Link
                    to={d.path}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`-ml-px block border-l py-[5px] pl-3.5 pr-2 text-[13.5px] leading-[1.45] transition-colors ${
                      active
                        ? "border-[#27664F] font-semibold text-[#153D32]"
                        : "border-transparent text-[#4B544E] hover:border-[#B58C50] hover:text-[#202923]"
                    }`}
                  >
                    {d.navTitle}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const hits = useMemo(() => searchDocs(query), [query]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = (hit: SearchHit) => {
    navigate(hit.path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] no-print" role="dialog" aria-modal="true" aria-label="Search documentation">
      <button
        type="button"
        aria-label="Close search"
        className="absolute inset-0 bg-[#153D32]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-xl border border-[#C9D3CA] bg-[#FDFCFA] shadow-[0_24px_60px_-24px_rgba(21,61,50,0.45)]">
        <div className="flex items-center gap-3 border-b border-[#DDE8DF] px-4 py-3">
          <Search className="w-4 h-4 text-[#66706A]" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the documentation — payment flow, EURC, signatories…"
            className="w-full bg-transparent text-[14px] text-[#202923] placeholder:text-[#98A39C] focus:outline-none"
            aria-label="Search documentation"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] p-1 text-[#66706A] hover:bg-[#EDEAE0] hover:text-[#202923] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[52vh] overflow-y-auto p-2">
          {query.trim().length < 2 && (
            <p className="px-2 py-3 text-[12.5px] text-[#66706A]">
              Type at least two letters. Search covers page titles, section headings and keywords.
            </p>
          )}
          {query.trim().length >= 2 && hits.length === 0 && (
            <p className="px-2 py-3 text-[13px] text-[#4B544E]">
              No match for “{query}”. Try “EURC”, “threshold”, “events” or “verify”.
            </p>
          )}
          <ul className="space-y-0.5">
            {hits.map((h, i) => (
              <li key={`${h.path}-${i}`}>
                <button
                  type="button"
                  onClick={() => go(h)}
                  className="flex w-full items-baseline gap-3 rounded-[3px] px-2.5 py-2 text-left hover:bg-[#EEF3EC] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0 translate-y-0.5 text-[#27664F]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium text-[#202923]">
                      {h.heading ?? h.page}
                    </span>
                    <span className="block truncate text-[12px] text-[#66706A]">
                      {h.heading ? `${h.page} · ` : ""}
                      {h.context}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function DocsShell({ meta, children }: { meta: DocMeta; children: ReactNode }) {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const headingIds = useMemo(() => meta.headings.map((h) => h.id), [meta]);
  const activeId = useActiveHeading(headingIds);
  const idx = DOCS.findIndex((d) => d.path === meta.path);
  const prev = idx > 0 ? DOCS[idx - 1] : undefined;
  const next = idx >= 0 && idx < DOCS.length - 1 ? DOCS[idx + 1] : undefined;

  useEffect(() => {
    document.title = `${meta.navTitle} · Amana Documentation`;
    const hash = location.hash.replace("#", "");
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else {
      window.scrollTo(0, 0);
    }
    setMobileNav(false);
  }, [location.pathname, location.hash, meta.navTitle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen bg-[#FDFCFA] text-[#202923]">
      {/* Documentation header */}
      <header className="sticky top-0 z-50 border-b border-[#DDE8DF] bg-[#F7F6F0]/95 backdrop-blur-md no-print">
        <div className="mx-auto flex h-[56px] max-w-[1400px] items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="shrink-0" aria-label="Amana home">
            <BrandLogo tone="dark" size="sm" />
          </Link>
          <span className="hidden h-4 w-px bg-[#C9D3CA] sm:block" aria-hidden="true" />
          <Link
            to="/docs"
            className="hidden text-[13px] font-medium text-[#4B544E] hover:text-[#153D32] sm:block whitespace-nowrap"
          >
            Documentation
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 border border-[#DDE8DF] bg-[#FDFCFA] px-2.5 py-[6px] text-[12.5px] text-[#66706A] hover:border-[#B58C50] hover:text-[#202923] transition-colors cursor-pointer"
              aria-label="Search documentation"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline font-mono text-[10px] text-[#98A39C] border border-[#DDE8DF] rounded-[2px] px-1">
                ⌘K
              </kbd>
            </button>
            <Link
              to="/verify"
              className="hidden items-center gap-1.5 px-2.5 py-[6px] text-[12.5px] font-medium text-[#153D32] hover:text-[#27664F] sm:inline-flex whitespace-nowrap"
            >
              Public verification
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 bg-[#153D32] px-3 py-[7px] text-[12.5px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-colors whitespace-nowrap"
            >
              Open application
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              className="inline-flex items-center justify-center border border-[#DDE8DF] bg-[#FDFCFA] p-2 text-[#202923] lg:hidden cursor-pointer"
              aria-label={mobileNav ? "Close documentation navigation" : "Open documentation navigation"}
              aria-expanded={mobileNav}
            >
              {mobileNav ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileNav && (
          <div className="lg:hidden border-t border-[#DDE8DF] bg-[#F7F6F0] max-h-[calc(100vh-56px)] overflow-y-auto">
            <div className="px-4 py-5 space-y-6">
              <SidebarNav currentPath={meta.path} onNavigate={() => setMobileNav(false)} />
              {meta.headings.length > 0 && (
                <div className="border-t border-[#DDE8DF] pt-4">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#66706A]">
                    On this page
                  </p>
                  <ul className="space-y-1.5">
                    {meta.headings.map((h) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          onClick={() => setMobileNav(false)}
                          className="block text-[13px] text-[#4B544E] hover:text-[#153D32]"
                        >
                          {h.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <DeployedContractsBar />

      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,780px)_212px] gap-x-10">
          {/* Left navigation (desktop) */}
          <aside className="hidden lg:block no-print">
            <div className="sticky top-[56px] max-h-[calc(100vh-56px)] overflow-y-auto py-8 pr-2">
              <SidebarNav currentPath={meta.path} />
              <div className="mt-8 border-t border-[#DDE8DF] pt-4 text-[11.5px] leading-[1.6] text-[#66706A]">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#98A39C]">Testnet prototype</p>
                <p className="mt-1">Figures and hashes reflect the live Stellar Testnet deployment.</p>
              </div>
            </div>
          </aside>

          {/* Article */}
          <main className="min-w-0 py-8 sm:py-10">
            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-[12px] text-[#66706A] no-print">
              <Link to="/docs" className="hover:text-[#153D32]">
                Docs
              </Link>
              {meta.path !== "/docs" && (
                <>
                  <span aria-hidden="true" className="text-[#B9C6BD]">
                    /
                  </span>
                  <span>{meta.group}</span>
                  <span aria-hidden="true" className="text-[#B9C6BD]">
                    /
                  </span>
                  <span className="text-[#202923]">{meta.navTitle}</span>
                </>
              )}
            </nav>

            <article className="docs-prose">
              <header className="mb-8">
                <p className="not-prose font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#B58C50]">
                  {meta.group} · Amana Documentation
                </p>
                <h1 className="font-display mt-3 text-[clamp(2.05rem,4.2vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#202923]">
                  {meta.title}
                </h1>
              </header>
              {children}
            </article>

            {/* Previous / next */}
            <nav aria-label="Documentation pagination" className="mt-14 grid grid-cols-1 gap-3 border-t border-[#DDE8DF] pt-6 sm:grid-cols-2 no-print">
              {prev ? (
                <Link
                  to={prev.path}
                  className="group border border-[#DDE8DF] bg-[#FDFCFA] px-4 py-3 hover:border-[#B58C50] transition-colors"
                >
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#66706A]">
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" /> Previous
                  </span>
                  <span className="mt-1 block font-display text-[17px] font-medium text-[#202923] group-hover:text-[#153D32]">
                    {prev.navTitle}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  to={next.path}
                  className="group border border-[#DDE8DF] bg-[#FDFCFA] px-4 py-3 text-right hover:border-[#B58C50] transition-colors sm:col-start-2"
                >
                  <span className="flex items-center justify-end gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#66706A]">
                    Next <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                  <span className="mt-1 block font-display text-[17px] font-medium text-[#202923] group-hover:text-[#153D32]">
                    {next.navTitle}
                  </span>
                </Link>
              )}
            </nav>

            <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#DDE8DF] pt-5 text-[12px] text-[#66706A] no-print">
              <span>Amana Documentation · Stellar Testnet prototype · engineering reference</span>
              <span className="flex items-center gap-4">
                <Link to="/verify" className="hover:text-[#153D32]">
                  Public record
                </Link>
                <Link to="/dashboard" className="hover:text-[#153D32]">
                  Application
                </Link>
              </span>
            </footer>
          </main>

          {/* Right: on this page */}
          <aside className="hidden xl:block no-print">
            {meta.headings.length > 0 && (
              <div className="sticky top-[56px] max-h-[calc(100vh-56px)] overflow-y-auto py-10">
                <p className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#66706A]">
                  On this page
                </p>
                <ul className="space-y-1 border-l border-[#DDE8DF]">
                  {meta.headings.map((h) => {
                    const active = activeId === h.id;
                    return (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          className={`-ml-px block border-l py-1 pl-3 text-[12.5px] leading-[1.4] transition-colors ${
                            active
                              ? "border-[#27664F] font-medium text-[#153D32]"
                              : "border-transparent text-[#66706A] hover:text-[#202923]"
                          }`}
                        >
                          {h.title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-6 border-t border-[#DDE8DF] pt-4">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#27664F]">
                    <Check className="w-3 h-3" aria-hidden="true" /> Live Testnet data
                  </span>
                  <p className="mt-1.5 text-[11.5px] leading-[1.55] text-[#66706A]">
                    Contract state, hashes and balances in these pages match the deployed fund.
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {searchOpen && <SearchPanel onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
