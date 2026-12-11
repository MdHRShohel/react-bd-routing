import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The published files must load in plain Node ESM (SSR without a bundler), not just in bundlers.
// 0.1.0 shipped extensionless relative imports and failed exactly here.
describe.runIf(existsSync("dist/index.js"))("dist in plain Node", () => {
  it("imports and checks a number", () => {
    const out = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", 'const m = await import("./dist/index.js"); const r = await m.defaultChecker("225150135"); console.log(typeof m.RoutingNumberInput, r.branch.name);'],
      { encoding: "utf8" },
    );
    expect(out.trim()).toBe("function Agrabad Branch");
  });
});
