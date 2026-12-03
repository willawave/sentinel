import Anthropic from "@anthropic-ai/sdk";
import { callCost } from "./cost.ts";
import { getForecast, getForecastTool } from "./tools/get-forecast.ts";

// Lesson 02: one tool, one round trip.
//   Call 1: question + tool definition  -> model replies with a tool_use block (or answers directly)
//   Our code runs get_forecast with the arguments the model chose
//   Call 2: everything again + tool_use + tool_result -> model writes the answer
// There is deliberately no loop. If call 2 asks for another tool, we stop: that's Lesson 03.

const MODEL = "claude-haiku-5-5";

// Flags:
//   --direct LAT,LON    run the tool alone, no model (test the tool in isolation, costs $0)
//   --no-description    Break 1: strip every description from the tool definition
//   --q "question"      ask something else (Break 2: a place NWS doesn't cover)
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : (args[i + 1] ?? "");
};

const direct = flag("--direct");
if (direct !== undefined) {
  const [lat, lon] = direct.split(",").map(Number);
  console.log(JSON.stringify(await getForecast(lat, lon), null, 2));
  process.exit(0);
}

const QUESTION = flag("--q") ?? "What's the weather risk for a roofing job in Omaha tomorrow?";

// Break 1: the model sees only the name "get_forecast" and the bare types {lat: number, lon: number}.
function stripDescriptions(tool: Anthropic.Tool): Anthropic.Tool {
  const props = tool.input_schema.properties as Record<string, Record<string, unknown>>;
  const bareProps = Object.fromEntries(
    Object.entries(props).map(([key, { description: _drop, ...rest }]) => [key, rest]),
  );
  const { description: _drop, ...bareTool } = tool;
  return { ...bareTool, input_schema: { ...tool.input_schema, properties: bareProps } };
}

const tools = args.includes("--no-description") ? [stripDescriptions(getForecastTool)] : [getForecastTool];

const client = new Anthropic();
const messages: Anthropic.MessageParam[] = [{ role: "user", content: QUESTION }];
let totalCost = 0;

function report(label: string, res: Anthropic.Message) {
  const cost = callCost(res.usage);
  totalCost += cost.total;
  console.log(
    `[${label}] stop_reason=${res.stop_reason}  in=${res.usage.input_tokens}  out=${res.usage.output_tokens}  $${cost.total.toFixed(6)}`,
  );
}

const textOf = (res: Anthropic.Message) =>
  res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");

console.log(`Question: ${QUESTION}`);
console.log(`Tool sent: ${JSON.stringify(tools[0])}\n`);

// ---- Call 1: the model decides: answer now, or ask for the tool? ----
const first = await client.messages.create({ model: MODEL, max_tokens: 1000, tools, messages });
report("call 1", first);

const toolUse = first.content.find((b) => b.type === "tool_use");
if (!toolUse) {
  console.log(`\nNo tool call. The model answered on its own:\n${textOf(first)}`);
  console.log(`\nTotal cost: $${totalCost.toFixed(6)}`);
  process.exit(0);
}

// This is everything the model "does" when it uses a tool: it writes this JSON and stops.
const preamble = textOf(first);
if (preamble) console.log(`Model text before the call: ${preamble}`);
console.log(`Model asked for: ${JSON.stringify({ id: toolUse.id, name: toolUse.name, input: toolUse.input })}\n`);

// ---- Our code runs the tool. The model only proposed arguments; we decide whether to run them. ----
// `input` is typed `unknown`: the schema guides the model, it doesn't guarantee anything at runtime.
// A minimal check for now; Lesson 05 replaces this with Zod.
const { lat, lon } = toolUse.input as { lat?: unknown; lon?: unknown };
let toolResult: Anthropic.ToolResultBlockParam;
try {
  if (typeof lat !== "number" || typeof lon !== "number") {
    throw new Error(`Expected numeric lat and lon, got ${JSON.stringify(toolUse.input)}`);
  }
  const forecast = await getForecast(lat, lon);
  const content = JSON.stringify(forecast);
  toolResult = { type: "tool_result", tool_use_id: toolUse.id, content };
  console.log(`Tool returned ${forecast.periods.length} periods for ${forecast.location} (${content.length} chars)\n`);
} catch (err) {
  // Hand the failure back to the model as data instead of crashing. is_error tells it the call failed.
  const message = err instanceof Error ? err.message : String(err);
  toolResult = { type: "tool_result", tool_use_id: toolUse.id, content: message, is_error: true };
  console.log(`Tool failed: ${message}\n`);
}

// ---- Call 2: stateless API, so resend the question, the model's own tool_use, and our result. ----
// The tool_result goes in a USER message: from the API's point of view, we are the ones answering.
messages.push({ role: "assistant", content: first.content });
messages.push({ role: "user", content: [toolResult] });

const second = await client.messages.create({ model: MODEL, max_tokens: 1000, tools, messages });
report("call 2", second);

if (second.stop_reason === "tool_use") {
  console.log("\nThe model wants ANOTHER tool call. No loop yet, so we stop here (Lesson 03).");
}
console.log(`\nReply:\n${textOf(second)}`);
console.log(`\nTotal cost: $${totalCost.toFixed(6)}`);
