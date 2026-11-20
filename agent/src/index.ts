import Anthropic from "@anthropic-ai/sdk";

// Lesson 01: one call to Claude, log tokens and cost.

const MODEL = "claude-haiku-5-5";

// USD per million tokens, from the Claude API pricing page (checked 2026-11-17).
// Haiku 5.5 is priced by prompt length: rates jump 5x once the prompt passes 100K tokens.
const LONG_PROMPT_THRESHOLD = 100_000;
const PRICES = {
  short: { input: 0.1, output: 0.5 },
  long: { input: 0.5, output: 2.5 },
};

const QUESTION = "What's the weather risk for a roofing job in Omaha tomorrow?";

// Break experiment: `pnpm start --pad 50000` prepends ~N tokens of filler.
// Measured: each repeat of the filler sentence is ~11 tokens (not the 5 I guessed).
const padIndex = process.argv.indexOf("--pad");
const padTokens = padIndex === -1 ? 0 : Number(process.argv[padIndex + 1]);
const filler = "Omaha forecast log entry. ".repeat(Math.round(padTokens / 11));
const PROMPT = filler ? `${filler}\n\n${QUESTION}` : QUESTION;

// Reads ANTHROPIC_API_KEY from process.env (loaded by --env-file).
const client = new Anthropic();

const response = await client.messages.create({
  model: MODEL,
  max_tokens: 300,
  messages: [{ role: "user", content: PROMPT }],
});

// content is an array of blocks, not a string. Keep only the text blocks.
const reply = response.content
  .filter((block) => block.type === "text")
  .map((block) => block.text)
  .join("\n");

const { input_tokens, output_tokens } = response.usage;
const tier = input_tokens > LONG_PROMPT_THRESHOLD ? "long" : "short";
const rate = PRICES[tier];
const inputCost = (input_tokens / 1_000_000) * rate.input;
const outputCost = (output_tokens / 1_000_000) * rate.output;

console.log(`Reply: ${reply}\n`);
console.log(`Model: ${response.model}`);
console.log(`Stop reason: ${response.stop_reason}`);
console.log(`Input tokens: ${input_tokens}   Output tokens: ${output_tokens}`);
console.log(
  `Cost: $${(inputCost + outputCost).toFixed(6)}  (input $${inputCost.toFixed(6)} + output $${outputCost.toFixed(6)}, ${tier}-prompt rates)`,
);
