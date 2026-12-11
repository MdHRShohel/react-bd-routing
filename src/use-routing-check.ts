"use client";

import { useEffect, useRef, useState } from "react";
import { defaultChecker, type RoutingCheck, type RoutingChecker } from "./check.js";

/**
 * - `incomplete`: fewer than nine digits, nothing to check yet
 * - `checking`: nine digits, waiting for the checker
 * - `valid`: a known branch, payable, nothing disagrees
 * - `warning`: a known branch, but something is wrong (bank name mismatch, can't receive a salary, settlement endpoint)
 * - `invalid`: not a branch in the dataset, or the prefix belongs to no bank
 * - `error`: the checker itself failed (network, etc.)
 */
export type RoutingStatus = "incomplete" | "checking" | "valid" | "warning" | "invalid" | "error";

export interface RoutingState {
  status: RoutingStatus;
  result: RoutingCheck | null;
  error: unknown;
}

export interface UseRoutingCheckOptions {
  /** The bank name stored with the number. When given, a mismatch becomes a `warning`. */
  bankName?: string | null;
  /** Replace the bundled dataset, e.g. to call your own API. */
  checker?: RoutingChecker;
}

export function statusOf(result: RoutingCheck): RoutingStatus {
  if (result.ok) return "valid";
  return result.branch ? "warning" : "invalid";
}

/**
 * Checks a routing number whenever it reaches nine digits, or whenever the bank name changes.
 * Results that arrive after the value has moved on are ignored.
 */
export function useRoutingCheck(routing: string, options: UseRoutingCheckOptions = {}): RoutingState {
  const { bankName, checker = defaultChecker } = options;
  const [state, setState] = useState<RoutingState>({ status: "incomplete", result: null, error: null });
  const latest = useRef(0);

  useEffect(() => {
    const run = ++latest.current;
    if (!/^\d{9}$/.test(routing)) {
      setState({ status: "incomplete", result: null, error: null });
      return;
    }
    setState((s) => ({ ...s, status: "checking", error: null }));
    Promise.resolve()
      .then(() => checker(routing, bankName))
      .then(
        (result) => {
          if (run === latest.current) setState({ status: statusOf(result), result, error: null });
        },
        (error: unknown) => {
          if (run === latest.current) setState({ status: "error", result: null, error });
        },
      );
  }, [routing, bankName, checker]);

  return state;
}
