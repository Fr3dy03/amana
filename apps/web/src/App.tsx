import { useEffect } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { WalletProvider } from "./services/wallet";
import { ChainDataProvider } from "./hooks/useChainData";
import { LandingPage } from "./pages/Landing";
import { DashboardPage } from "./pages/Dashboard";
import { FundPage } from "./pages/Fund";
import { FundSetupPage } from "./pages/FundSetup";
import { AllocationsPage } from "./pages/Allocations";
import { DisbursementsPage } from "./pages/Disbursements";
import { NewDisbursementPage } from "./pages/NewDisbursement";
import { DisbursementDetailPage } from "./pages/DisbursementDetail";
import { ActivityPage } from "./pages/Activity";
import { VerifyPage } from "./pages/Verify";
import { GuidePage } from "./pages/Guide";
import { DocsIndexPage, DocsSlugPage } from "./docs/DocsRoutes";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppDisbursementRedirect() {
  const { id } = useParams();
  return <Navigate to={`/disbursements/${id ?? ""}`} replace />;
}

function NotFound() {
  return (
    <div className="min-h-screen bg-[#F7F6F0] flex flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-[12px] text-[#66706A]">404</p>
      <h1 className="font-display mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#202923]">
        That page does not exist.
      </h1>
      <p className="mt-2 max-w-md text-[14px] text-[#4B544E]">
        Use the links below to get back to the fund workspace or the public record.
      </p>
      <div className="mt-6 flex items-center gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center px-4 py-2.5 text-[13.5px] font-medium text-[#FDFCFA] bg-[#202923] hover:bg-[#2A352F] rounded-[5px]"
        >
          Open workspace
        </Link>
        <Link
          to="/verify"
          className="text-[13.5px] font-semibold text-[#202923] underline underline-offset-4"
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
            <Route path="/fund/setup" element={<FundSetupPage />} />
            <Route path="/allocations" element={<AllocationsPage />} />
            <Route path="/disbursements" element={<DisbursementsPage />} />
            <Route path="/disbursements/new" element={<NewDisbursementPage />} />
            <Route path="/disbursements/:id" element={<DisbursementDetailPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/docs" element={<DocsIndexPage />} />
            <Route path="/docs/:slug" element={<DocsSlugPage />} />
            {/* /app/* aliases for the workspace routes */}
            <Route path="/app" element={<Navigate to="/dashboard" replace />} />
            <Route path="/app/funds" element={<Navigate to="/fund" replace />} />
            <Route path="/app/funds/:id" element={<Navigate to="/fund" replace />} />
            <Route
              path="/app/disbursements"
              element={<Navigate to="/disbursements" replace />}
            />
            <Route
              path="/app/disbursements/new"
              element={<Navigate to="/disbursements/new" replace />}
            />
            <Route path="/app/disbursements/:id" element={<AppDisbursementRedirect />} />
            <Route path="/app/activity" element={<Navigate to="/activity" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ChainDataProvider>
      </WalletProvider>
    </BrowserRouter>
  );
}
