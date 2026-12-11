import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { normalizeRouting, RoutingNumberInput, type RoutingCheck, type RoutingChecker, type RoutingState } from "../src";

// Real dataset: 225150135 is CITY BANK PLC, Agrabad Branch, CHATTOGRAM.
const AGRABAD = "225150135";

const status = () => screen.getByRole("status");
const input = () => screen.getByLabelText("Routing number");

describe("normalizeRouting", () => {
  it("keeps digits only and caps at nine", () => {
    expect(normalizeRouting("225-150 135")).toBe(AGRABAD);
    expect(normalizeRouting("2251501359999")).toBe(AGRABAD);
    expect(normalizeRouting("abc")).toBe("");
  });
});

describe("RoutingNumberInput with the bundled dataset", () => {
  it("names the bank, branch and district of a valid number", async () => {
    render(<RoutingNumberInput label="Routing number" />);
    await userEvent.type(input(), AGRABAD);
    await waitFor(() => expect(status()).toHaveTextContent("CITY BANK PLC, Agrabad Branch (CHATTOGRAM)"));
    expect(input().closest("[data-status]")).toHaveAttribute("data-status", "valid");
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it("ignores letters and separators while typing", async () => {
    render(<RoutingNumberInput label="Routing number" />);
    await userEvent.type(input(), "22a5-150 1x35");
    expect(input()).toHaveValue(AGRABAD);
  });

  it("accepts a pasted number with dashes and spaces", async () => {
    render(<RoutingNumberInput label="Routing number" />);
    await userEvent.click(input());
    await userEvent.paste("225 - 150 - 135");
    expect(input()).toHaveValue(AGRABAD);
    await waitFor(() => expect(status()).toHaveTextContent("Agrabad Branch"));
  });

  it("warns when the stored bank name doesn't match the number", async () => {
    render(<RoutingNumberInput label="Routing number" bankName="CITIBANK N.A" defaultValue={AGRABAD} />);
    await waitFor(() => expect(status()).toHaveTextContent('stored bank name "CITIBANK N.A" disagrees'));
    expect(input().closest("[data-status]")).toHaveAttribute("data-status", "warning");
    // The branch is still named, so the user can see which bank it really is.
    expect(status()).toHaveTextContent("CITY BANK PLC, Agrabad Branch");
  });

  it("marks an unknown number invalid and sets aria-invalid", async () => {
    render(<RoutingNumberInput label="Routing number" defaultValue="999999999" />);
    await waitFor(() => expect(input()).toHaveAttribute("aria-invalid", "true"));
    expect(status()).toHaveTextContent("prefix 999 belongs to no bank");
  });

  it("shows the hint until there is something to report", async () => {
    render(<RoutingNumberInput label="Routing number" hint="Nine digits, from a cheque leaf" />);
    expect(status()).toHaveTextContent("Nine digits, from a cheque leaf");
    await userEvent.type(input(), "2251");
    expect(status()).toHaveTextContent("Nine digits, from a cheque leaf");
  });

  it("links the input to the live status region", () => {
    render(<RoutingNumberInput label="Routing number" aria-describedby="extra" />);
    const ids = input().getAttribute("aria-describedby")!.split(" ");
    expect(ids).toContain("extra");
    expect(ids).toContain(status().id);
    expect(status()).toHaveAttribute("aria-live", "polite");
    expect(input()).toHaveAttribute("inputmode", "numeric");
  });
});

describe("RoutingNumberInput with a custom checker", () => {
  const fake: RoutingCheck = {
    routing: AGRABAD,
    ok: true,
    problems: [],
    branch: { routing: AGRABAD, name: "Test Branch", district: null, bankCode: "225", bankName: "TEST BANK", payable: true },
  };

  it("uses the checker you pass, with the bank name", async () => {
    const checker = vi.fn<RoutingChecker>(() => fake);
    render(<RoutingNumberInput label="Routing number" checker={checker} bankName="Test" defaultValue={AGRABAD} />);
    await waitFor(() => expect(status()).toHaveTextContent("TEST BANK, Test Branch"));
    expect(checker).toHaveBeenCalledWith(AGRABAD, "Test");
  });

  it("does not call the checker before nine digits", async () => {
    const checker = vi.fn<RoutingChecker>(() => fake);
    render(<RoutingNumberInput label="Routing number" checker={checker} />);
    await userEvent.type(input(), "22515013");
    expect(checker).not.toHaveBeenCalled();
  });

  it("reports a checker failure without crashing", async () => {
    const checker: RoutingChecker = () => Promise.reject(new Error("offline"));
    render(<RoutingNumberInput label="Routing number" checker={checker} defaultValue={AGRABAD} />);
    await waitFor(() => expect(status()).toHaveTextContent("Couldn't check this number right now."));
  });

  it("drops a slow result once the value has moved on", async () => {
    let release!: (r: RoutingCheck) => void;
    const slow: RoutingChecker = () => new Promise<RoutingCheck>((r) => (release = r));
    render(<RoutingNumberInput label="Routing number" checker={slow} defaultValue={AGRABAD} />);
    await userEvent.type(input(), "{backspace}");
    release(fake);
    await new Promise((r) => setTimeout(r, 20));
    expect(status()).not.toHaveTextContent("TEST BANK");
    expect(input().closest("[data-status]")).toHaveAttribute("data-status", "incomplete");
  });

  it("calls onResult and supports a custom renderer", async () => {
    const seen: string[] = [];
    render(
      <RoutingNumberInput
        label="Routing number"
        checker={() => fake}
        defaultValue={AGRABAD}
        onResult={(s: RoutingState) => seen.push(s.status)}
        renderResult={(s) => (s.result ? <b>ok:{String(s.result.ok)}</b> : null)}
      />,
    );
    await waitFor(() => expect(status()).toHaveTextContent("ok:true"));
    expect(seen).toContain("valid");
  });
});

describe("controlled use", () => {
  it("follows the value prop and reports digits only", async () => {
    const changes: string[] = [];
    function Form() {
      const [v, setV] = useState("");
      return (
        <RoutingNumberInput
          label="Routing number"
          value={v}
          onChange={(next) => {
            changes.push(next);
            setV(next);
          }}
        />
      );
    }
    render(<Form />);
    await userEvent.type(input(), "2a2");
    expect(input()).toHaveValue("22");
    expect(changes.at(-1)).toBe("22");
  });
});
