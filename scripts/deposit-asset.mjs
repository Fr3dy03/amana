// AMANA — deposit an approved stablecoin into the deployed fund contract.
//
//   node scripts/deposit-asset.mjs EURC 10
//   node scripts/deposit-asset.mjs USDC 250
//
// Pulls `amount` (display units, 7 decimals — verified per asset) of an approved
// asset from the admin wallet into the fund via `deposit(asset, from, amount)`,
// then records the public transaction in deployments/testnet/deployment.json
// (demo.deposits[CODE]); the previous record is kept in demo.depositHistory.

import { Horizon } from "@stellar/stellar-sdk";
import {
  HORIZON_URL,
  ASSETS,
  assetByCode,
  keypairFromCli,
  readDeployment,
  writeDeployment,
  makeClient,
  sentHash,
  formatUnits,
  parseUnits,
  explorerTx,
} from "./lib/common.mjs";

async function main() {
  const [codeArg, amountArg] = process.argv.slice(2);
  const asset = assetByCode(String(codeArg ?? "").toUpperCase());
  if (!asset) {
    throw new Error(
      `Unknown asset code '${codeArg ?? ""}'. Approved assets: ${ASSETS.map((a) => a.code).join(", ")}`,
    );
  }
  if (!amountArg) throw new Error("Usage: node scripts/deposit-asset.mjs <USDC|EURC> <amount>");
  const amount = parseUnits(amountArg, asset.decimals);
  if (amount <= 0n) throw new Error("Amount must be positive");

  const deployment = readDeployment();
  const admin = keypairFromCli("amana-admin");
  const horizon = new Horizon.Server(HORIZON_URL);

  // Check the admin can actually cover the deposit before touching the contract.
  const account = await horizon.loadAccount(admin.publicKey());
  const line = account.balances.find(
    (b) => b.asset_code === asset.code && b.asset_issuer === asset.issuer,
  );
  const adminBalance = line ? parseUnits(line.balance, asset.decimals) : 0n;
  console.log(`[admin] ${asset.code} balance: ${formatUnits(adminBalance, asset.decimals)}`);
  if (adminBalance < amount) {
    throw new Error(
      `Admin holds ${formatUnits(adminBalance, asset.decimals)} ${asset.code} — cannot deposit ${amountArg}`,
    );
  }

  const client = makeClient(deployment.contractId, admin);
  console.log(`[deposit] ${amountArg} ${asset.code} -> ${deployment.contractId}`);
  const tx = await client.deposit({
    asset: asset.sacAddress,
    from: admin.publicKey(),
    amount,
  });
  const sent = await tx.signAndSend();
  const hash = sentHash(sent);
  const totalDeposited = formatUnits(sent.result.unwrap(), asset.decimals);
  console.log(`[deposit] confirmed — cumulative ${asset.code} deposited: ${totalDeposited}`);
  console.log(`[deposit] ${explorerTx(hash)}`);

  const demo = deployment.demo ?? {};
  demo.deposits = demo.deposits ?? {};
  const prior = demo.deposits[asset.code];
  if (prior) {
    demo.depositHistory = Array.isArray(demo.depositHistory) ? demo.depositHistory : [];
    demo.depositHistory.push({ code: asset.code, ...prior });
  }
  demo.deposits[asset.code] = {
    amount: amountArg,
    asset: asset.sacAddress,
    txHash: hash,
    totalDeposited,
  };
  deployment.demo = demo;
  writeDeployment(deployment);
  console.log(`[done] deployment.json updated (demo.deposits.${asset.code}).`);
}

main().catch((err) => {
  console.error("\nDEPOSIT FAILED:", err?.message ?? err);
  if (err?.response) console.error(JSON.stringify(err.response?.data ?? err.response, null, 2));
  process.exit(1);
});
