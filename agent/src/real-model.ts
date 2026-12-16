import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { callCost } from "./cost.ts";
import { getForecastTool } from "./tools/get-forecast.ts";
import { listJobsTool } from "./tools/list-jobs.ts";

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

// Lesson 4: optional `system` prompt. It's a top-level parameter, not a message,
// but like `tools` it's resent (and paid for) on every call.
// Lesson 5: optional `schema`. Pass one and the API is told what shape the final answer must have.
// Leave it out and the model is free to write whatever it likes.
export async function realModel(
  messages: Anthropic.MessageParam[],
  system?: string,
  schema?: z.ZodType,
): Promise<Anthropic.Message> {
  calls++;
  const reply = await client.messages.create({
    model: MODEL,
    // Lesson 4: thinking tokens come out of the SAME max_tokens budget as the answer.
    // At 2000, call 2 spent everything thinking about 10 jobs x 7 forecasts and wrote nothing.
    // Lesson 5: MAX_TOKENS=1500 pnpm loop lowers the cap for one run.
    max_tokens: Number(process.env.MAX_TOKENS ?? 8000),
    // Lesson 4: jobs are preloaded by loop.ts (code decides the range), so the model gets
    // only get_forecast. To compare with the tool version, swap in the commented line.
    tools: [getForecastTool],
    // tools: [getForecastTool, listJobsTool],
    ...(system ? { system } : {}),
    ...(schema ? { output_config: { format: zodOutputFormat(schema) } } : {}),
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
