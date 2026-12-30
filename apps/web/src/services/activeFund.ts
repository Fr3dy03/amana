/**
 * Optional locally deployed fund override.
 *
 * When someone deploys a fund from the app with their own wallet (Fund setup page), the
 * new deployment is remembered in this browser's localStorage and the app reads that fund
 * instead of the bundled demo deployment. The override is per browser; nothing about the
 * bundled demo manifest changes.
 */

export const ACTIVE_FUND_KEY = "amana.activeFund.v1";

export interface ActiveFundOverride {
  contractId: string;
  fundId: string;
  fundName: string;
  deployedAt: string;
  /** Administrator address that signed the in-app deployment. */
  deployedBy: string;
}

const CONTRACT_ID_RE = /^C[A-Z2-7]{55}$/;

export function readActiveFundOverride(): ActiveFundOverride | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(ACTIVE_FUND_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveFundOverride>;
    if (typeof parsed.contractId !== "string" || !CONTRACT_ID_RE.test(parsed.contractId)) {
      return null;
    }
    return {
      contractId: parsed.contractId,
      fundId: typeof parsed.fundId === "string" ? parsed.fundId : "",
      fundName: typeof parsed.fundName === "string" ? parsed.fundName : "Local fund",
      deployedAt: typeof parsed.deployedAt === "string" ? parsed.deployedAt : "",
      deployedBy: typeof parsed.deployedBy === "string" ? parsed.deployedBy : "",
    };
  } catch {
    return null;
  }
}

export function writeActiveFundOverride(override: ActiveFundOverride): void {
  try {
    window.localStorage.setItem(ACTIVE_FUND_KEY, JSON.stringify(override));
  } catch {
    // Storage unavailable (private mode): the deployment result page still shows the address.
  }
}

export function clearActiveFundOverride(): void {
  try {
    window.localStorage.removeItem(ACTIVE_FUND_KEY);
  } catch {
    // ignore
  }
}
