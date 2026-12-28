import { Category } from "@amana/contract-client";
import { CATEGORY_LABELS } from "./config";

/** Map on-chain Category enum codes to display names. */
export const CATEGORY_NAMES: Record<number, string> = {
  [Category.Water]: "Water",
  [Category.Education]: "Education",
  [Category.Health]: "Health",
  [Category.Energy]: "Energy",
  [Category.Infrastructure]: "Infrastructure",
  [Category.Environment]: "Environment",
  [Category.Enterprise]: "Enterprise",
  [Category.Other]: "Other",
};

export function categoryName(code: number): string {
  return CATEGORY_NAMES[code] ?? "Other";
}

export function categoryLabelByCode(code: number): string {
  const name = categoryName(code);
  return CATEGORY_LABELS[name] ?? name;
}
