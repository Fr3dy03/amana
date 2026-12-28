import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import { WalletProvider } from "./services/wallet";
import { ChainDataProvider } from "./hooks/useChainData";
import { LandingPage } from "./pages/Landing";
import { DashboardPage } from "./pages/Dashboard";
import { FundPage } from "./pages/Fund";
import { AllocationsPage } from "./pages/Allocations";
import { DisbursementsPage } from "./pages/Disbursements";
import { NewDisbursementPage } from "./pages/NewDisbursement";
import { DisbursementDetailPage } from "./pages/DisbursementDetail";
import { ActivityPage } from "./pages/Activity";
import { VerifyPage } from "./pages/Verify";
import { GuidePage } from "./pages/Guide";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-[12px] text-[#737880]">404</p>
      <h1 className="font-display mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#0E0E10]">
        That page does not exist.
      </h1>
      <p className="mt-2 max-w-md text-[14px] text-[#575B62]">
        Use the links below to get back to the fund workspace or the public record.
      </p>
      <div className="mt-6 flex items-center gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center px-4 py-2.5 text-[13.5px] font-medium text-[#FFFFFF] bg-[#0E0E10] hover:bg-[#24242A] rounded-[5px]"
        >
          Open workspace
        </Link>
        <Link
          to="/verify"
          className="text-[13.5px] font-semibold text-[#0E0E10] underline underline-offset-4"
        >
          Public record
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <WalletProvider>
        <ChainDataProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/fund" element={<FundPage />} />
            <Route path="/allocations" element={<AllocationsPage />} />
            <Route path="/disbursements" element={<DisbursementsPage />} />
            <Route path="/disbursements/new" element={<NewDisbursementPage />} />
            <Route path="/disbursements/:id" element={<DisbursementDetailPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ChainDataProvider>
      </WalletProvider>
    </BrowserRouter>
  );
}
