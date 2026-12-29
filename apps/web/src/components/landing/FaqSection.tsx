import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Reveal } from "../ui/Reveal";

const FAQ_ITEMS = [
  {
    index: "01",
    question: "Is this handling real money?",
    answer:
      "No. Amana runs on Stellar Testnet with test stablecoins (USDC and EURC) that have no monetary value. The transactions are real Testnet transactions — signed with real Testnet keys and visible on Stellar Expert — but nothing here touches real funds.",
  },
  {
    index: "02",
    question: "What does the smart contract actually enforce?",
    answer:
      "The approved asset allowlist, the approval threshold, the stored asset, recipient and amount, per-asset fund reservations, and replay protection. Below the threshold, execution is refused with ThresholdNotMet. A paid request can never be paid again, a request's asset can never be changed, and there is no function that edits a request after it is created.",
  },
  {
    index: "03",
    question: "Can the administrator release funds alone?",
    answer:
      "No. The administrator can create requests and cancel pending ones (which releases the reservation), but a payment only moves after the configured signatories approve it on-chain.",
  },
  {
    index: "04",
    question: "Do I need a wallet to inspect the books?",
    answer:
      "No. The public verification page is read-only and requires no wallet or login. The activity trail can also be exported as CSV, and confirmed transactions link to Stellar Expert.",
  },
  {
    index: "05",
    question: "What does a wallet signature prove — and what doesn't it prove?",
    answer:
      "A signature proves that a specific key authorised a specific transaction. It does not make the underlying community resolution legally valid, and committees remain responsible for fair meetings, vendor vetting and real-world oversight.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<string | null>("01");

  return (
    <section id="faq" className="bg-[#F7F6F0] py-24 sm:py-28 border-t border-[#DDE8DF] scroll-mt-16">
      <div className="max-w-[960px] mx-auto px-5 sm:px-8 space-y-12">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-semibold tracking-[-0.038em] text-[#202923]">
              Questions, answered plainly.
            </h2>
            <p className="text-[13.5px] text-[#4B544E]">Testnet scope &amp; design choices</p>
          </div>
        </Reveal>

        <Reveal delay={60}>
          <div className="border-t border-[#C9D3CA]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openIndex === item.index;
              return (
                <div key={item.index} className="border-b border-[#DDDCD0]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : item.index)}
                    className="w-full py-6 flex items-center justify-between gap-6 text-left cursor-pointer group"
                  >
                    <span className="flex items-baseline gap-4 sm:gap-6">
                      <span className="font-mono text-[12px] text-[#66706A] tabular-nums shrink-0">
                        {item.index}
                      </span>
                      <span className="text-[16px] sm:text-[17.5px] font-semibold text-[#202923] group-hover:text-[#27664F] transition-colors">
                        {item.question}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 transition-colors ${
                        isOpen ? "text-[#27664F]" : "text-[#4B544E] group-hover:text-[#202923]"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="w-4.5 h-4.5" aria-hidden="true" />
                      ) : (
                        <Plus className="w-4.5 h-4.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="pb-6 pl-9 sm:pl-12 pr-8 text-[15px] leading-[1.68] text-[#4B544E] max-w-[64ch] animate-amana-in">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
