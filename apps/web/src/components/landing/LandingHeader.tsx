import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "../ui/brand";

const NAV_LINKS = [
  { label: "Product", href: "/#product" },
  { label: "How it works", href: "/#how" },
  { label: "Currencies", href: "/#currencies" },
  { label: "Why Stellar", href: "/#stellar" },
  { label: "Docs", href: "/docs", route: true },
  { label: "Verify", href: "/verify", route: true },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        scrolled || mobileOpen
          ? "bg-[#F7F6F0]/95 backdrop-blur-md border-b border-[#DDE8DF]"
          : "bg-[#F7F6F0] border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-[66px] max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link to="/" className="shrink-0" aria-label="Amana home">
          <BrandLogo tone="dark" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-[#4B544E]"
        >
          {NAV_LINKS.map((item) =>
            item.route ? (
              <Link key={item.href} to={item.href} className="whitespace-nowrap hover:text-[#153D32] transition-colors">
                {item.label}
              </Link>
            ) : (
              <a key={item.href} href={item.href} className="whitespace-nowrap hover:text-[#153D32] transition-colors">
                {item.label}
              </a>
            ),
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-4 shrink-0">
          <Link
            to="/verify"
            className="text-[13.5px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC] hover:decoration-[#153D32] whitespace-nowrap"
          >
            Public record
          </Link>
          <Link
            to="/dashboard"
            className="group inline-flex items-center justify-center gap-1.5 bg-[#153D32] px-4 py-2.5 text-[13.5px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-[background-color,transform] duration-150 active:scale-[0.985] whitespace-nowrap"
          >
            <span>Open application</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-[#202923] hover:bg-[#EDEAE0] cursor-pointer"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-landing-nav"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-landing-nav"
          aria-label="Mobile navigation"
          className="lg:hidden bg-[#F7F6F0] border-t border-[#DDE8DF] px-5 pt-2 pb-6 space-y-1 animate-amana-in"
        >
          {NAV_LINKS.map((item) =>
            item.route ? (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-3 text-[15px] font-medium text-[#202923] border-b border-[#DDE8DF] hover:text-[#27664F]"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-3 text-[15px] font-medium text-[#202923] border-b border-[#DDE8DF] hover:text-[#27664F]"
              >
                {item.label}
              </a>
            ),
          )}
          <div className="pt-4 flex flex-col gap-3">
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 text-[14px] font-semibold text-[#FDFCFA] bg-[#153D32] hover:bg-[#27664F]"
            >
              <span>Open application</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/docs"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center px-5 py-3 text-[14px] font-semibold text-[#153D32] border border-[#C9D3CA] hover:border-[#153D32]"
            >
              Read the documentation
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
