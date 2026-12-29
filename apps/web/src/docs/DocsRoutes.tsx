import { Link, useParams } from "react-router-dom";
import { docBySlug } from "./nav";
import { DocsOverviewPage } from "./pages/Overview";
import { DocsUnderstandPage, DocsWhyPage } from "./pages/StartHere";
import {
  DocsPaymentFlowPage,
  DocsAuthorizationPage,
  DocsMultiAssetPage,
} from "./pages/Mechanics";
import { DocsStellarPage, DocsVerifyPaymentPage, DocsPrivacyPage } from "./pages/Evidence";
import { DocsTestnetPage, DocsDevelopersPage, DocsStatusPage } from "./pages/Guides";

export function DocsIndexPage() {
  return <DocsOverviewPage />;
}

export function DocsSlugPage() {
  const { slug = "" } = useParams();
  if (!docBySlug(slug)) return <DocsNotFound />;
  switch (slug) {
    case "understand":
      return <DocsUnderstandPage />;
    case "why":
      return <DocsWhyPage />;
    case "payment-flow":
      return <DocsPaymentFlowPage />;
    case "authorization":
      return <DocsAuthorizationPage />;
    case "multi-asset":
      return <DocsMultiAssetPage />;
    case "stellar":
      return <DocsStellarPage />;
    case "verify-payment":
      return <DocsVerifyPaymentPage />;
    case "privacy":
      return <DocsPrivacyPage />;
    case "testnet":
      return <DocsTestnetPage />;
    case "developers":
      return <DocsDevelopersPage />;
    case "status":
      return <DocsStatusPage />;
    default:
      return <DocsNotFound />;
  }
}

function DocsNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F0] px-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#66706A]">Documentation · 404</p>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-0.035em] text-[#202923]">
        That page is not in the documentation.
      </h1>
      <p className="mt-3 max-w-md text-[14px] leading-[1.6] text-[#4B544E]">
        Start from the documentation overview, or open the public verification page for the live
        Testnet fund.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/docs"
          className="inline-flex items-center bg-[#153D32] px-4 py-2.5 text-[13.5px] font-semibold text-[#FDFCFA] hover:bg-[#27664F] transition-colors"
        >
          Documentation overview
        </Link>
        <Link
          to="/verify"
          className="text-[13.5px] font-semibold text-[#153D32] underline underline-offset-4 decoration-[#B7C9BC]"
        >
          Public verification
        </Link>
      </div>
    </div>
  );
}
