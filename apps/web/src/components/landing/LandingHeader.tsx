import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "../ui/brand";

const NAV_LINKS = [
  { label: "Lifecycle", href: "/#governance" },
  { label: "Allocations", href: "/#ledger" },
  { label: "Planner", href: "/#sandbox" },
  { label: "Verify", href: "/verify" },
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
          ? "bg-[#F7F7F5]/95 backdrop-blur-md border-b border-[#DDDDD7]"
          : "bg-[#F7F7F5] border-b border-transparent"
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-[#D93B1E] transition-[transform,opacity] duration-150 ease-out"
        style={{ transform: `scaleX(${progress})`, opacity: scrolled && !mobileOpen ? 1 : 0 }}
      />

      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-8">
        <Link to="/" className="shrink-0" aria-label="Amana home">
          <BrandLogo tone="dark" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-[14px] font-medium text-[#575B62]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 hover:text-[#0E0E10] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <Link
            to="/dashboard"
            className="group inline-flex items-center justify-center gap-1.5 px-4.5 py-2 text-[13.5px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#232329] rounded-[5px] whitespace-nowrap shrink-0 transition-[background-color,transform] duration-150 active:scale-[0.985]"
          >
            <span>Open workspace</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#0E0E10] hover:bg-[#ECECE8] rounded-[5px] cursor-pointer"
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
          className="md:hidden bg-[#F7F7F5] border-t border-[#DDDDD7] px-5 pt-2 pb-6 space-y-1 animate-amana-in"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-3 text-[15px] font-medium text-[#0E0E10] border-b border-[#DDDDD7] hover:text-[#D93B1E]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-4">
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 text-[14px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#232329] rounded-[5px]"
            >
              <span>Open workspace</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
