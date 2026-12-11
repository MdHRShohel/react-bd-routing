# react-bd-routing

A React input for Bangladesh bank routing numbers. Type or paste nine digits, and it tells you the bank, branch and district, or what's wrong with the number:

- **Valid:** `CITY BANK PLC, Agrabad Branch (CHATTOGRAM)`
- **Warning:** a real branch, but the stored bank name doesn't match it (City Bank vs Citibank N.A.), the bank can't receive salaries, or it's a settlement endpoint rather than a branch
- **Invalid:** not a branch in the dataset, or a prefix that belongs to no bank

The checks come from [`bd-bank-routing`](https://github.com/MdHRShohel/bd-bank-routing), an open dataset of 63 institutions and 11,426 branches. Every row traces to its source.

```bash
npm install react-bd-routing
```

```tsx
import { RoutingNumberInput } from "react-bd-routing";

<RoutingNumberInput
  label="Routing number"
  bankName={employee.bankName}          // optional: cross-check the stored bank name
  onResult={({ status, result }) => {}} // "valid" | "warning" | "invalid" | ...
/>
```

## Why

On a payroll or payout form, a wrong routing number doesn't fail loudly. The money goes to someone else's account. The usual mistakes are a digit off, City Bank stored as Citibank, or a "TRUNCATION POINT" picked from a dropdown as if it were a branch. This input catches all three while the person is still on the form.

## It stays out of your bundle until it's needed

The dataset is loaded with a dynamic `import()` only when a full nine-digit number is there to check. In a test bundle (esbuild, `--splitting`, minified), the app chunk that uses the input was **2.1 KB**. The dataset landed in its own **~790 KB** chunk, about 130 KB gzipped, fetched on first use.

If you'd rather check on your server, pass your own checker, and the dataset is never loaded:

```tsx
<RoutingNumberInput
  label="Routing number"
  checker={async (routing, bankName) => {
    const res = await fetch(`/api/routing/${routing}?bank=${encodeURIComponent(bankName ?? "")}`);
    return res.json(); // { routing, ok, problems, branch }
  }}
/>
```

## Props

| Prop | Type | |
|---|---|---|
| `label` | `ReactNode` | Required. Rendered as a real `<label>`. |
| `value` / `onChange` | `string` / `(digits: string) => void` | Controlled use. `onChange` always gets digits only, at most nine. |
| `defaultValue` | `string` | Uncontrolled starting value. |
| `bankName` | `string \| null` | Bank name stored with the number. A mismatch becomes a `warning`. |
| `onResult` | `(state: RoutingState) => void` | Called as the status changes. |
| `checker` | `(routing, bankName) => RoutingCheck \| Promise<RoutingCheck>` | Replaces the bundled dataset. |
| `hint` | `ReactNode` | Help text shown until there's a result. |
| `renderResult` | `(state) => ReactNode` | Replaces the default result text. |
| `wrapperClassName` | `string` | Class for the wrapper. `className` goes on the `<input>`. |

Other `<input>` props (`name`, `required`, `disabled`, `placeholder`, `aria-*`, …) pass through.

## Statuses

`incomplete` → `checking` → `valid` | `warning` | `invalid`, or `error` if your checker throws. A result that arrives after the user has changed the number is dropped.

## Styling

It ships unstyled. The wrapper has `data-status`, and the result parts have `data-part` attributes:

```css
[data-status="valid"] input   { border-color: green; }
[data-status="warning"] input { border-color: orange; }
[data-status="invalid"] input { border-color: red; }
[data-part="problems"]        { color: #b45309; }
```

## Accessibility

- A real `<label>`, `inputMode="numeric"` (number pad on phones), and `aria-invalid` when the number is invalid.
- The result sits in a `role="status"` polite live region linked through `aria-describedby`, so a screen reader announces the bank, or the problem, when the check settles.
- Paste works with dashes and spaces (`225-150-135`). Letters are dropped as you type.

## Hook only

Bring your own input:

```tsx
import { useRoutingCheck } from "react-bd-routing";
const { status, result } = useRoutingCheck(digits, { bankName });
```

## Tests

`npm test` runs 15 tests (Vitest + Testing Library). They cover typing and pasting, the real dataset (a valid number, a bank-name mismatch, an unknown prefix), custom checkers, checker failure, stale results, controlled mode, the accessibility wiring, and that the built files load in plain Node ESM. CI runs them on React 18 and 19.

## License

MIT. The dataset is from [bd-bank-routing](https://github.com/MdHRShohel/bd-bank-routing). See its README for sources.
