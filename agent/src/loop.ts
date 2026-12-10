// Lesson 2.5 · YOUR FILE. You write the loop.
//
// Plumbing you can use (Claude wrote these):
import type Anthropic from "@anthropic-ai/sdk";
import { fakeModel, type Script } from "./fake-model.ts";
import { getForecast } from "./tools/get-forecast.ts";
import { json } from "stream/consumers";

// Run with:  pnpm loop                 (normal script)
//            pnpm loop forever         (Break 1)
//            pnpm loop unknown-tool    (Break 2)
const script = (process.argv[2] ?? "normal") as Script;

// The conversation. The fake model, like the real one, sees ONLY this array.
const messages: Anthropic.MessageParam[] = [
  {
    role: "user",
    content: "What's the weather risk for a roofing job in Omaha tomorrow?",
  },
];

// ---- Your loop starts here ----

const MAX_TURNS = 10;
let count = 0;
while (true) {
  if (count >= MAX_TURNS) {
    console.log(`STOPPED: hit max turns (${MAX_TURNS}) - agent did not finish`);
    break;
  }
  const reply = await fakeModel(messages, script);
  console.log(JSON.stringify(reply, null, 2));
  messages.push({ role: "assistant", content: reply.content });
  if (reply.stop_reason !== "tool_use") {
    console.log(`DONE: ${reply.stop_reason}`);
    break;
  } else {
    const toolUse = reply.content.find((b) => b.type === "tool_use");
    console.log("TOOL_USE: ", toolUse);
    if (!toolUse) {
      throw new Error("stop_reason was tool_use but no tool_use block found");
    }
    if (toolUse.name !== "get_forecast") {
      messages.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: `Unknown tool: ${toolUse.name}. Available tools: get_forecast.`,
            is_error: true,
          },
        ],
      });
      count++;
      continue;
    }
    const { lat, lon } = toolUse.input as { lat: number; lon: number };
    const forecast = await getForecast(lat, lon);
    console.log(
      `TOOL RAN: ${forecast.location} - ${forecast.periods[0].shortForecast}`,
    );
    messages.push({
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: JSON.stringify(forecast),
        },
      ],
    });
    count++;
  }
}
console.log("FULL_CONVERSATION:", JSON.stringify(messages, null, 2));
