// Lesson 5 · PLUMBING (Claude wrote this; you don't need to edit it).
//
// Bench test for parseRisks(): no API key, no tokens, no NWS.
//   pnpm check-risk

import { parseRisks } from "./risk.ts";
import { samples } from "./risk-samples.ts";

for (const [name, text] of Object.entries(samples)) {
  try {
    const result = parseRisks(text);
    console.log(result.ok ? `${name}: ACCEPTED` : `${name}: REJECTED  ${result.error.replace(/\s+/g, " ")}`);
  } catch (err: unknown) {
    console.log(`${name}: CRASHED   parseRisks threw: ${err instanceof Error ? err.message : String(err)}`);
  }
}
