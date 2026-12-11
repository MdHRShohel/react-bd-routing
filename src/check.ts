/**
 * The result shape the input works with, and the default checker.
 *
 * The default checker imports `bd-bank-routing` only when a full nine-digit
 * number is there to check, so the ~130 KB (gzipped) dataset is a separate
 * chunk that loads on first use instead of sitting in your main bundle.
 */

export interface RoutingBranch {
  readonly routing: string;
  readonly name: string;
  readonly district: string | null;
  readonly bankCode: string;
  readonly bankName: string;
  readonly payable: boolean;
}

export interface RoutingCheck {
  readonly routing: string;
  /** True only when the number is a known branch that can receive a payment and nothing disagrees. */
  readonly ok: boolean;
  /** Every problem found, in words you can show a user. */
  readonly problems: readonly string[];
  /** The branch the number belongs to, or null when it isn't in the dataset. */
  readonly branch: RoutingBranch | null;
}

/** Anything that can check a routing number: the bundled dataset, or your own API. */
export type RoutingChecker = (routing: string, bankName?: string | null) => RoutingCheck | Promise<RoutingCheck>;

/** Checks against the bundled bd-bank-routing dataset, loaded on first use. */
export const defaultChecker: RoutingChecker = async (routing, bankName) => {
  const { check } = await import("bd-bank-routing");
  return check(routing, bankName);
};

/** Keeps digits only and caps at nine, so "225-150 135" pastes as "225150135". */
export function normalizeRouting(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 9);
}
