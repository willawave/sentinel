import Anthropic from "@anthropic-ai/sdk";
import { callCost } from "./cost.ts";
import { getForecastTool } from "./tools/get-forecast.ts";

// Lesson 3 · PLUMBING (Claude wrote this; you don't need to edit it).
//
// The real model, with the same shape as fakeModel(): give it the messages, get a reply back.
// Swapping it into loop.ts is the one-line change from Lesson 2.5:
//     const reply = await fakeModel(messages, script);
//  →  const reply = await realModel(messages);
//
// Differences from the fake:
//   - It costs money. Every call logs this turn's tokens and cost, plus the running total.
//   - It actually READS what you send back. (The fake ignored your tool results.)
//   - It sends the get_forecast definition, so the model knows the tool exists.

const MODEL = "claude-haiku-5-5";
const client = new Anthropic();

let calls = 0;
let runningCost = 0;

export async function realModel(messages: Anthropic.MessageParam[]): Promise<Anthropic.Message> {
  calls++;
  const reply = await client.messages.create({
    model: MODEL,
    max_tokens: 1000,
    tools: [getForecastTool],
    // Lesson 3 Break 2: FORCE_TOOL=1 sets tool_choice "any", so the model MUST call a tool
    // every turn. It can never answer, so it never says end_turn. Only your code can stop it.
    ...(process.env.FORCE_TOOL === "1" ? { tool_choice: { type: "any" as const } } : {}),
    messages,
  });
  const cost = callCost(reply.usage);
  runningCost += cost.total;
  console.log(
    `  [real model] call ${calls}: sent ${messages.length} message(s) | ` +
      `in=${reply.usage.input_tokens} out=${reply.usage.output_tokens} | ` +
      `$${cost.total.toFixed(6)} this call, $${runningCost.toFixed(6)} total | stop_reason=${reply.stop_reason}`,
  );
  return reply;
}
