import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { StrKey } from "@stellar/stellar-sdk";
import { CheckCircle2, Download, Rocket } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { TestnetNotice } from "../components/ui/data";
import {
  Button,
  CopyButton,
  FieldLabel,
  INPUT_CLASSES,
  MONO_INPUT_CLASSES,
} from "../components/ui/controls";
import { useChainData } from "../hooks/useChainData";
import { useWallet } from "../services/wallet";
import { explorerContract, explorerTx, shortAddr } from "../services/format";
import { ASSET_LIST, assetForSac } from "../services/assets";
import {
  ACTIVE_FUND_NAME,
  CONTRACT_ID,
  EXPLORER_BASE,
  FUND_META,
  HORIZON_URL,
  IS_LOCAL_FUND,
  NETWORK_PASSPHRASE,
  POLICY,
  RPC_URL,
} from "../services/config";
import { deployFund, type DeployProgress, type DeployResult } from "../services/deployFund";
import { clearActiveFundOverride, writeActiveFundOverride } from "../services/activeFund";

function slugifyFundId(name: string): string {
  const upper = name
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toUpperCase();
  return upper.replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}

export function FundSetupPage() {
  const { fund } = useChainData();
  const wallet = useWallet();
  const threshold = fund?.threshold ?? POLICY.threshold;
  const signatories = fund?.signatories ?? [];

  function signatoryLabel(index: number): string {
    if (IS_LOCAL_FUND) return `Signatory ${String.fromCharCode(65 + index)}`;
    return (
      (FUND_META.signatoryLabels as Record<string, string>)[`signatory${index + 1}`] ??
      `Signatory ${index + 1}`
    );
  }

  // ----- Current fund configuration (read from the live contract) -----
  const currencies = (fund?.assets ?? []).map((sac) => assetForSac(sac).code);

  // ----- New fund setup form -----
  const [fundName, setFundName] = useState("");
  const [fundId, setFundId] = useState("");
  const [fundIdTouched, setFundIdTouched] = useState(false);
  const [signatoriesText, setSignatoriesText] = useState("");
  const [thresholdText, setThresholdText] = useState("");
  const [assets, setAssets] = useState<string[]>(["USDC", "EURC"]);
  const [adminIdentity, setAdminIdentity] = useState("amana-admin");
  const [generated, setGenerated] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [deploySteps, setDeploySteps] = useState<string[]>([]);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [deployResult, setDeployResult] = useState<DeployResult | null>(null);

  const effectiveFundId = fundIdTouched ? fundId : slugifyFundId(fundName);
  const signerList = useMemo(
    () =>
      signatoriesText
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    [signatoriesText],
  );
  const thresholdValue = thresholdText === "" ? Math.min(2, Math.max(1, signerList.length)) : Number(thresholdText);

  const errors = useMemo(() => {
    const list: string[] = [];
    if (!fundName.trim()) list.push("Give the fund a name.");
    if (!effectiveFundId.trim()) list.push("The on-chain fund reference cannot be empty.");
    else if (effectiveFundId.trim().length > 64) {
      list.push("The fund reference must be 64 characters or fewer.");
    }
    if (!adminIdentity.trim()) list.push("Name the Stellar CLI identity that will sign the setup.");
    for (const s of signerList) {
      if (!StrKey.isValidEd25519PublicKey(s)) {
        list.push(`"${s.length > 12 ? `${s.slice(0, 6)}…${s.slice(-4)}` : s}" is not a valid Stellar account address (G…).`);
      }
    }
    if (signerList.length === 0) list.push("Add at least one signatory address.");
    if (signerList.length > 10) list.push("At most 10 signatories are supported.");
    if (new Set(signerList).size !== signerList.length) {
      list.push("Each signatory address can appear only once.");
    }
    if (!Number.isInteger(thresholdValue) || thresholdValue < 1) {
      list.push("Choose how many approvals each payment needs.");
    } else if (signerList.length > 0 && thresholdValue > signerList.length) {
      list.push("Required approvals cannot exceed the number of signatories.");
    }
    if (assets.length === 0) list.push("Choose at least one currency.");
    return list;
  }, [fundName, effectiveFundId, adminIdentity, signerList, thresholdValue, assets]);

  const valid = errors.length === 0;

  function toggleAsset(code: string) {
    setAssets((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  }

  function downloadSetup() {
    if (!valid) return;
    const setup = {
      fundId: effectiveFundId.trim(),
      fundName: fundName.trim(),
      adminIdentity: adminIdentity.trim(),
      threshold: thresholdValue,
      signatories: signerList,
      assets,
    };
    const blob = new Blob([`${JSON.stringify(setup, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fund-setup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setGenerated(true);
  }

  const deployCommands = [
    "# 1. Make your administrator key available to the Stellar CLI (once)",
    `stellar keys add ${adminIdentity.trim() || "amana-admin"}`,
    "",
    "# 2. Validate the setup file — no keys, no network",
    "node scripts/deploy-testnet.mjs --check-config ./fund-setup.json",
    "",
    "# 3. Deploy the fund contract and initialise it (the administrator key signs)",
    "node scripts/deploy-testnet.mjs --config ./fund-setup.json",
    "",
    "# 4. Point this app at the new fund, then rebuild",
    "node scripts/sync-deployment.mjs && npm run build",
  ].join("\n");

  function downloadDeploymentFile() {
    if (!deployResult) return;
    const manifest = {
      network: "testnet",
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
      horizonUrl: HORIZON_URL,
      explorerBase: EXPLORER_BASE,
      deployedAt: new Date().toISOString(),
      contractId: deployResult.contractId,
      fundId: effectiveFundId.trim(),
      fundName: fundName.trim(),
      wasmSha256: deployResult.wasmSha256,
      wasmSizeBytes: deployResult.wasmSizeBytes,
      uploadWasmTxHash: deployResult.uploadTxHash,
      deployTxHash: deployResult.deployTxHash,
      initializeTxHash: deployResult.initializeTxHash,
      assets: ASSET_LIST.filter((a) => assets.includes(a.code)).map((a) => ({
        ...a,
        network: "testnet",
        enabled: true,
      })),
      accounts: { admin: deployResult.admin, signatories: signerList },
      policy: {
        threshold: thresholdValue,
        signatories: signerList.length,
        note: "Configured from the fund setup page in the app.",
        signerRotation: "Fixed at initialize (a new fund means a new deployment).",
        assetPolicy: "Immutable allowlist fixed at initialize.",
      },
      links: {
        contract: explorerContract(deployResult.contractId),
        uploadWasmTx: explorerTx(deployResult.uploadTxHash),
        deployTx: explorerTx(deployResult.deployTxHash),
        initializeTx: explorerTx(deployResult.initializeTxHash),
      },
    };
    const blob = new Blob([`${JSON.stringify(manifest, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deployment.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function deployWithWallet() {
    if (!valid || !wallet.address || deploying) return;
    setDeploying(true);
    setDeployError(null);
    setDeployResult(null);
    setDeploySteps([]);
    try {
      const result = await deployFund(
        {
          wallet,
          fundId: effectiveFundId.trim(),
          fundName: fundName.trim(),
          threshold: thresholdValue,
          signatories: signerList,
          assetCodes: assets,
        },
        (p: DeployProgress) => {
          setDeploySteps((prev) =>
            prev[prev.length - 1] === p.message ? prev : [...prev, p.message],
          );
        },
      );
      setDeployResult(result);
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : String(err));
    } finally {
      setDeploying(false);
    }
  }

  function useLocalFund() {
    if (!deployResult) return;
    writeActiveFundOverride({
      contractId: deployResult.contractId,
      fundId: effectiveFundId.trim(),
      fundName: fundName.trim(),
      deployedAt: new Date().toISOString(),
      deployedBy: deployResult.admin,
    });
    window.location.assign("/dashboard");
  }

  function switchBackToDemo() {
    clearActiveFundOverride();
    window.location.assign("/fund/setup");
  }

  return (
    <AppShell
      title="Fund setup"
      breadcrumb={
        <>
          <Link to="/fund" className="hover:text-[#202923]">
            Fund
          </Link>{" "}
          / <span className="font-medium text-[#202923]">Fund setup</span>
        </>
      }
    >
      <div className="space-y-7">
        <div className="space-y-1.5">
          <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold tracking-[-0.035em] leading-[1.05] text-[#202923]">
            Fund setup
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-[1.6] text-[#4B544E]">
            Current configuration, and a guided setup for a new fund.
          </p>
        </div>

        <TestnetNotice compact />

        {IS_LOCAL_FUND && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E9DCC2] bg-[#F7EFDF]/70 px-4 py-3 text-[13px] text-[#8A6428]">
            <span>
              This browser is using a fund deployed locally{" "}
              <span className="font-mono text-[12px]">{shortAddr(CONTRACT_ID, 5)}</span>.
            </span>
            <Button variant="secondary" size="sm" onClick={switchBackToDemo}>
              Switch back to the bundled demo fund
            </Button>
          </div>
        )}

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E3D6] pb-3">
            <h2 className="text-[17px] font-semibold text-[#202923]">
              This fund&apos;s configuration
            </h2>
            <Link
              to="/verify"
              className="text-[13px] font-semibold text-[#27664F] hover:text-[#153D32]"
            >
              Public record →
            </Link>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-[13.5px]">
            <div>
              <dt className="text-[12px] text-[#66706A]">Fund name</dt>
              <dd className="mt-0.5 font-medium text-[#202923]">{ACTIVE_FUND_NAME}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#66706A]">Approval rule</dt>
              <dd className="mt-0.5 font-medium text-[#202923]">
                Any {threshold} of the {signatories.length} designated signatories
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#66706A]">Administrator</dt>
              <dd className="mt-0.5 text-[#202923]">
                {IS_LOCAL_FUND ? "Administrator" : FUND_META.adminLabel}{" "}
                {fund && (
                  <span className="font-mono text-[12px] text-[#66706A]">
                    {shortAddr(fund.admin, 4)}
                    {wallet.address === fund.admin ? " · you" : ""}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#66706A]">Currencies</dt>
              <dd className="mt-0.5 font-medium text-[#202923]">
                {currencies.join(" and ") || "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[12px] text-[#66706A]">Designated signatories</dt>
              <dd className="mt-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {signatories.map((addr, i) => (
                  <span key={addr} className="rounded-[6px] bg-[#F7F6F0] px-3 py-2 text-[12.5px]">
                    <span className="font-semibold text-[#202923]">{signatoryLabel(i)}</span>
                    <span className="block font-mono text-[11px] text-[#66706A]">
                      {shortAddr(addr, 4)}
                      {wallet.address === addr ? " · you" : ""}
                    </span>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          <p className="text-[12.5px] leading-[1.55] text-[#66706A]">
            Fixed at creation. Changing signatories, threshold or currencies means a new fund.
          </p>
        </section>

        <section className="rounded-[10px] border border-[#DDE8DF] bg-[#FDFCFA] p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#E7E3D6] pb-3 space-y-1">
            <h2 className="text-[17px] font-semibold text-[#202923]">Set up a new fund</h2>
            <p className="max-w-2xl text-[13px] leading-[1.6] text-[#4B544E]">
              A new fund is a new contract. Fill in the details and deploy it with your connected
              wallet, or take the setup file to the Stellar CLI.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="setup-name">Fund name</FieldLabel>
                <input
                  id="setup-name"
                  value={fundName}
                  maxLength={80}
                  onChange={(e) => {
                    setFundName(e.target.value);
                    setGenerated(false);
                  }}
                  className={INPUT_CLASSES}
                  placeholder="Maji Bora Water Trust"
                />
                <p className="text-[12px] text-[#66706A]">
                  Shown in the app and used to derive the on-chain fund reference.
                </p>
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="setup-ref" hint={`${effectiveFundId.length}/64`}>
                  On-chain fund reference
                </FieldLabel>
                <input
                  id="setup-ref"
                  value={effectiveFundId}
                  onChange={(e) => {
                    setFundId(e.target.value);
                    setFundIdTouched(true);
                    setGenerated(false);
                  }}
                  className={MONO_INPUT_CLASSES}
                  placeholder="MAJI-BORA-WATER-TRUST"
                />
                <p className="text-[12px] text-[#66706A]">
                  Up to 64 characters. Unique to this fund&apos;s on-chain record.
                </p>
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="setup-signers" hint={`${signerList.length} of 10`}>
                  Signatory wallet addresses
                </FieldLabel>
                <textarea
                  id="setup-signers"
                  rows={4}
                  value={signatoriesText}
                  onChange={(e) => {
                    setSignatoriesText(e.target.value);
                    setGenerated(false);
                  }}
                  className={`${MONO_INPUT_CLASSES} leading-[1.6]`}
                  placeholder={"G…\nG…\nG…"}
                />
                <p className="text-[12px] text-[#66706A]">
                  One Stellar address per line. These wallets approve every payment.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="setup-threshold">Approvals required per payment</FieldLabel>
                  <input
                    id="setup-threshold"
                    type="number"
                    min={1}
                    max={Math.max(1, signerList.length)}
                    value={
                      thresholdText === ""
                        ? String(Math.min(2, Math.max(1, signerList.length)))
                        : thresholdText
                    }
                    onChange={(e) => {
                      setThresholdText(e.target.value);
                      setGenerated(false);
                    }}
                    className={MONO_INPUT_CLASSES}
                  />
                  <p className="text-[12px] text-[#66706A]">
                    e.g. 2 with 3 signatories = &ldquo;any 2 of 3&rdquo;.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="setup-admin">
                    Administrator key (Stellar CLI identity)
                  </FieldLabel>
                  <input
                    id="setup-admin"
                    value={adminIdentity}
                    onChange={(e) => {
                      setAdminIdentity(e.target.value);
                      setGenerated(false);
                    }}
                    className={MONO_INPUT_CLASSES}
                  />
                </div>
              </div>

              <fieldset>
                <legend className="text-[13px] font-semibold text-[#202923]">
                  Approved currencies
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ASSET_LIST.filter((a) => a.enabled).map((a) => {
                    const on = assets.includes(a.code);
                    return (
                      <label
                        key={a.code}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium ${
                          on
                            ? "border-[#27664F] bg-[#DDE8DF] text-[#153D32]"
                            : "border-[#DDE8DF] bg-[#FDFCFA] text-[#4B544E]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => {
                            toggleAsset(a.code);
                            setGenerated(false);
                          }}
                          className="accent-[#27664F]"
                        />
                        {a.code} — {a.name}
                      </label>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[12px] text-[#66706A]">
                  Only the verified Testnet USDC and EURC contracts can be approved.
                </p>
              </fieldset>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-[10px] border border-[#DDE8DF] bg-[#F7F6F0] p-4 sm:p-5 space-y-3">
                <h3 className="text-[14.5px] font-semibold text-[#202923]">Review the new fund</h3>
                <dl className="space-y-2 text-[13px]">
                  {[
                    ["Fund name", fundName.trim() || "—"],
                    ["Fund reference", effectiveFundId.trim() || "—"],
                    ["Administrator key", adminIdentity.trim() || "—"],
                    [
                      "Signatories",
                      signerList.length > 0
                        ? `${signerList.length} address${signerList.length === 1 ? "" : "es"}`
                        : "—",
                    ],
                    [
                      "Approval rule",
                      signerList.length > 0 && Number.isInteger(thresholdValue) && thresholdValue >= 1
                        ? `Any ${thresholdValue} of ${signerList.length} must approve each payment`
                        : "—",
                    ],
                    ["Currencies", assets.length > 0 ? assets.join(" and ") : "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-3">
                      <dt className="text-[#4B544E]">{label}</dt>
                      <dd className="max-w-[62%] break-words text-right font-medium text-[#202923]">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                {errors.length > 0 && (
                  <ul className="space-y-1 rounded-[6px] border border-[#E9DCC2] bg-[#F7EFDF] px-3.5 py-2.5 text-[12.5px] text-[#8A6428]">
                    {errors.map((e) => (
                      <li key={e}>• {e}</li>
                    ))}
                  </ul>
                )}
                <Button
                  className="w-full"
                  onClick={() => void deployWithWallet()}
                  disabled={!valid || !wallet.address || deploying}
                  busy={deploying}
                >
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                  Deploy with the connected wallet
                </Button>
                <p className="text-[12px] leading-[1.5] text-[#66706A]">
                  {wallet.address
                    ? `Your wallet (${shortAddr(wallet.address, 4)}) pays the fees, signs three transactions and becomes the fund administrator.`
                    : "Connect a wallet to deploy from this page. The connected wallet becomes the administrator."}
                </p>
                {deploySteps.length > 0 && (
                  <ul className="space-y-1 rounded-[6px] border border-[#DDE8DF] bg-[#FDFCFA] px-3.5 py-2.5 text-[12px] text-[#4B544E]">
                    {deploySteps.map((step) => (
                      <li key={step}>• {step}</li>
                    ))}
                  </ul>
                )}
                {deployError && (
                  <p
                    role="alert"
                    className="rounded-[6px] border border-[#E9DCC2] bg-[#F7EFDF] px-3.5 py-2.5 text-[12.5px] text-[#8A6428]"
                  >
                    Deployment not completed: {deployError}
                  </p>
                )}
                {deployResult && (
                  <div
                    id="deploy-result"
                    className="space-y-2 rounded-[8px] border border-[#C9D9CC] bg-[#DDE8DF]/70 px-3.5 py-3 text-[12.5px] text-[#153D32]"
                  >
                    <p className="font-semibold">Fund deployed</p>
                    <p className="break-all font-mono text-[11.5px]">{deployResult.contractId}</p>
                    <p className="break-all font-mono text-[11px] leading-[1.7] text-[#3A453F]">
                      upload {deployResult.uploadTxHash}
                      <br />
                      deploy {deployResult.deployTxHash}
                      <br />
                      initialize {deployResult.initializeTxHash}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" onClick={useLocalFund}>
                        Use this fund now
                      </Button>
                      <Button size="sm" variant="secondary" onClick={downloadDeploymentFile}>
                        Download deployment.json
                      </Button>
                    </div>
                    <p className="text-[11.5px] leading-[1.5] text-[#3A453F]">
                      &ldquo;Use this fund now&rdquo; switches this browser to the new fund. To make
                      it the default for a build, save the file as
                      deployments/testnet/deployment.json and run: node scripts/sync-deployment.mjs
                      &amp;&amp; npm run build
                    </p>
                  </div>
                )}
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={downloadSetup}
                  disabled={!valid}
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download fund-setup.json for the CLI
                </Button>
                {generated && (
                  <p className="flex items-start gap-2 text-[12.5px] leading-[1.5] text-[#27664F]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    fund-setup.json downloaded. Run the commands on the right from the repository
                    root.
                  </p>
                )}
              </div>

              <div className="rounded-[10px] border border-[#DDE8DF] bg-[#F7F6F0] p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#66706A]">
                    Stellar CLI commands
                  </p>
                  <CopyButton text={deployCommands} label="Copy commands" />
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11.5px] leading-[1.7] text-[#3A453F]">
                  {deployCommands}
                </pre>
              </div>

              <p className="text-[12px] leading-[1.55] text-[#66706A]">
                The deploy command uploads the contract code, creates the fund and records the
                administrator, signatories, approval rule and currencies in one signed transaction.
                Requires Node, the Stellar CLI and{" "}
                <code className="font-mono">npm run contract:build</code> (once). See{" "}
                <Link
                  to="/docs/developers"
                  className="font-semibold text-[#27664F] underline underline-offset-2"
                >
                  For developers
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
