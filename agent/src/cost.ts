import type Anthropic from "@anthropic-ai/sdk";

// Lesson 01 pricing, moved here in Lesson 02 because a tool round trip makes two calls
// and each one is billed on its own.

// USD per million tokens, from the Claude API pricing page (checked 2026-11-17).
// Haiku 5.5 is priced by prompt length: rates jump 5x once the prompt passes 100K tokens.
const LONG_PROMPT_THRESHOLD = 100_000;
const PRICES = {
  short: { input: 0.1, output: 0.5 },
  long: { input: 0.5, output: 2.5 },
};

export function callCost(usage: Anthropic.Usage) {
  const tier = usage.input_tokens > LONG_PROMPT_THRESHOLD ? "long" : "short";
  const rate = PRICES[tier];
  const input = (usage.input_tokens / 1_000_000) * rate.input;
  const output = (usage.output_tokens / 1_000_000) * rate.output;
  return { tier, input, output, total: input + output };
}
