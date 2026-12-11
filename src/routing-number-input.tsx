"use client";

import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { normalizeRouting, type RoutingCheck, type RoutingChecker } from "./check.js";
import { useRoutingCheck, type RoutingState, type RoutingStatus } from "./use-routing-check.js";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "children"
>;

export interface RoutingNumberInputProps extends NativeInputProps {
  /** Visible label. Required for accessibility. Pass a string or any node. */
  label: ReactNode;
  /** Controlled value (digits). Pair with `onChange`. */
  value?: string;
  /** Uncontrolled starting value. */
  defaultValue?: string;
  /** Called with digits only, at most nine. */
  onChange?: (routing: string) => void;
  /** The bank name stored with this number. A mismatch is reported as a warning. */
  bankName?: string | null;
  /** Called each time a check settles (and with `incomplete` while typing). */
  onResult?: (state: RoutingState) => void;
  /** Replace the bundled dataset, e.g. with a call to your own API. */
  checker?: RoutingChecker;
  /** Help text under the input, shown while there's no result to show. */
  hint?: ReactNode;
  /** Replace the default result panel. Return null to show nothing. */
  renderResult?: (state: RoutingState) => ReactNode;
  /** Class for the wrapping element. Use `className` for the input itself. */
  wrapperClassName?: string;
}

const messages: Record<RoutingStatus, string> = {
  incomplete: "",
  checking: "Checking…",
  valid: "",
  warning: "",
  invalid: "",
  error: "Couldn't check this number right now.",
};

function DefaultResult({ status, result }: { status: RoutingStatus; result: RoutingCheck | null }) {
  if (status === "checking" || status === "error") return <span>{messages[status]}</span>;
  if (!result) return null;
  const b = result.branch;
  return (
    <>
      {b && (
        <span data-part="branch">
          {b.bankName}, {b.name}
          {b.district ? ` (${b.district})` : ""}
        </span>
      )}
      {result.problems.length > 0 && (
        <ul data-part="problems">
          {result.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * A text input for a nine-digit Bangladesh bank routing number.
 *
 * Accepts digits only (pasting "225-150 135" works), checks the number once it's complete,
 * and announces the bank and branch, or what's wrong, in a polite live region. It's unstyled:
 * style it through `className`, `wrapperClassName` and the `data-status` attribute.
 */
export function RoutingNumberInput({
  label,
  value,
  defaultValue = "",
  onChange,
  bankName,
  onResult,
  checker,
  hint,
  renderResult,
  wrapperClassName,
  id,
  ...input
}: RoutingNumberInputProps) {
  const autoId = useId();
  const inputId = id ?? `routing-${autoId}`;
  const statusId = `${inputId}-status`;
  const controlled = value !== undefined;
  const [inner, setInner] = useState(() => normalizeRouting(defaultValue));
  const routing = controlled ? normalizeRouting(value) : inner;

  const state = useRoutingCheck(routing, { bankName, checker });
  const report = useRef(onResult);
  report.current = onResult;
  useEffect(() => {
    report.current?.(state);
  }, [state]);

  const shown = renderResult ? renderResult(state) : <DefaultResult status={state.status} result={state.result} />;
  const showHint = hint && (state.status === "incomplete" || shown == null);

  return (
    <div className={wrapperClassName} data-status={state.status}>
      <label htmlFor={inputId}>{label}</label>
      <input
        {...input}
        id={inputId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        value={routing}
        aria-invalid={state.status === "invalid" || undefined}
        aria-describedby={[input["aria-describedby"], statusId].filter(Boolean).join(" ")}
        onChange={(e) => {
          const next = normalizeRouting(e.target.value);
          if (!controlled) setInner(next);
          onChange?.(next);
        }}
      />
      <div id={statusId} role="status" aria-live="polite" data-part="status">
        {showHint ? hint : shown}
      </div>
    </div>
  );
}
