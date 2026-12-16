// Lesson 2.5 · YOUR FILE. You write the loop.
//
// Plumbing you can use (Claude wrote these):
import type Anthropic from "@anthropic-ai/sdk";
import { addDays, todayISO, weekday } from "./dates.ts";
import { type Script } from "./fake-model.ts";
import { realModel } from "./real-model.ts";
import { parseRisks, RiskReportSchema } from "./risk.ts";
import { getForecast } from "./tools/get-forecast.ts";
import { listJobs } from "./tools/list-jobs.ts";
import { findJobProblems } from "./risk.ts";

// Run with:  pnpm loop                 (normal script)
//            pnpm loop forever         (Break 1)
//            pnpm loop unknown-tool    (Break 2)
const script = (process.argv[2] ?? "normal") as Script;

const today = todayISO();
const jobs = listJobs(today, addDays(today, 2));
const system = `Today is ${weekday(today)}, ${today}. Times are America/Chicago.`;

// The conversation. The fake model, like the real one, sees ONLY this array.
const messages: Anthropic.MessageParam[] = [
  {
    role: "user",
    content: `Which of these jobs are at weather risk? One line per job: risk level and reason.\n\n${JSON.stringify(jobs)}`,
  },
];

// ---- Your loop starts here ----

const MAX_TURNS = 6;
const MAX_ERRORS = 2;
let count = 0;
let errorCount = 0;
while (true) {
  if (count >= MAX_TURNS) {
    console.log(`STOPPED: hit max turns (${MAX_TURNS}) - agent did not finish`);
    break;
  }
  const reply = await realModel(messages, system, RiskReportSchema);
  console.log(
    "BLOCKS:",
    reply.content.map((b) => b.type),
  );
  messages.push({ role: "assistant", content: reply.content });
  for (const block of reply.content) {
    if (block.type === "text") console.log(block.text);
  }
  if (reply.stop_reason === "end_turn") {
    const text = reply.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    const result = parseRisks(text);
    if (result.ok) {
      console.table(result.report.risks);
      const scheduleIds = jobs.jobs.map((j) => j.id);
      const problems = findJobProblems(result.report, scheduleIds);
      if (problems.length > 0) {
        console.log(`STOPPED: bad report - ${problems.join(", ")}`);
      } else {
        console.log("DONE: valid risk report");
      }
    } else {
      console.log(`STOPPED: Parse Risk Error - ${result.error}`);
    }
    break;
  }
  if (reply.stop_reason !== "tool_use") {
    console.log(`STOPPED: ${reply.stop_reason} - answer incomplete`);
    break;
  }
  const toolUse = reply.content.filter((b) => b.type === "tool_use");
  console.log("TOOL_USE: ", toolUse);
  if (toolUse.length === 0) {
    throw new Error("stop_reason was tool_use but no tool_use block found");
  }
  const results: Anthropic.ToolResultBlockParam[] = [];
  for (const block of toolUse) {
    if (block.name !== "get_forecast") {
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: `Unknown tool: ${block.name}. Available tools: get_forecast.`,
        is_error: true,
      });
      continue;
    }
    const { lat, lon } = block.input as { lat: number; lon: number };
    try {
      const forecast = await getForecast(lat, lon);
      console.log(
        `TOOL RAN: ${forecast.location} - ${forecast.periods[0].shortForecast}`,
      );
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: JSON.stringify(forecast),
      });
    } catch (err: unknown) {
      results.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: err instanceof Error ? err.message : String(err),
        is_error: true,
      });
      console.log(
        "GET_FORECAST ERROR: ",
        err instanceof Error ? err.message : String(err),
      );
    }
  }
  messages.push({ role: "user", content: results });
  if (results.some((b) => b.is_error)) {
    errorCount++;
  } else {
    errorCount = 0;
  }
  if (errorCount >= MAX_ERRORS) {
    console.log("STOPPED: forecast is unavailable");
    break;
  }
  count++;
}
