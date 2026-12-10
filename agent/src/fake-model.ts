import type Anthropic from "@anthropic-ai/sdk";

// Lesson 2.5 · PLUMBING (Claude wrote this; you don't need to edit it).
//
// A fake model. It plays the part of Claude in your loop:
//   - It has no network and no API key, and it can't run anything.
//   - It only RETURNS scripted messages in the same shape a real Claude reply has
//     (role, content blocks, stop_reason).
// Lesson 3 replaces fakeModel(...) with client.messages.create(...). That's a one-line change.
//
// Like a real API, it checks your loop's homework on every call: if its last reply had a
// tool_use, your next messages must include a matching tool_result (same tool_use_id).
// If they don't, it throws the same kind of 400 error the real API would.

export type FakeReply = Pick<Anthropic.Message, "role" | "content" | "stop_reason">;
export type Script = "normal" | "forever" | "unknown-tool";

const OMAHA = { lat: 41.2565, lon: -95.9345 };

let calls = 0;
let nextId = 1;

const toolUse = (name: string, input: unknown): Anthropic.ToolUseBlock => ({
  type: "tool_use",
  id: `toolu_fake_${String(nextId++).padStart(3, "0")}`,
  name,
  input,
  caller: { type: "direct" },
});
const text = (t: string): Anthropic.TextBlock => ({ type: "text", text: t, citations: null });

export async function fakeModel(
  messages: Anthropic.MessageParam[],
  script: Script = "normal",
): Promise<FakeReply> {
  calls++;
  console.log(`  [fake model] call ${calls}: received ${messages.length} message(s)`);
  checkToolResults(messages);

  // Break 1: never stops asking.
  if (script === "forever") {
    return {
      role: "assistant",
      content: [text("I need another forecast."), toolUse("get_forecast", OMAHA)],
      stop_reason: "tool_use",
    };
  }

  // Reply 1: ask for a tool. (Break 2 asks for a tool your code doesn't have.)
  if (calls === 1) {
    const name = script === "unknown-tool" ? "get_tide_chart" : "get_forecast";
    return {
      role: "assistant",
      content: [text("Let me check the forecast."), toolUse(name, OMAHA)],
      stop_reason: "tool_use",
    };
  }

  // Reply 2: the final answer. No tool request.
  return {
    role: "assistant",
    content: [text("Rain likely tomorrow. Reschedule the roof.")],
    stop_reason: "end_turn",
  };
}

// The same contract the real API enforces.
function checkToolResults(messages: Anthropic.MessageParam[]) {
  const blocks = (m?: Anthropic.MessageParam) => (m && Array.isArray(m.content) ? m.content : []);
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (m.role === "assistant" && blocks(m).some((b) => b.type === "tool_result")) {
      throw new Error(
        `400 invalid_request_error: messages[${i}] is an assistant message containing a tool_result. ` +
          `tool_result blocks belong in a user message.`,
      );
    }
    if (m.role === "user") {
      const prevAsked = blocks(messages[i - 1])
        .filter((b) => b.type === "tool_use")
        .map((b) => (b as { id: string }).id);
      for (const b of blocks(m)) {
        if (b.type !== "tool_result") continue;
        const id = (b as { tool_use_id?: string }).tool_use_id;
        if (!id || !prevAsked.includes(id)) {
          throw new Error(
            `400 invalid_request_error: messages[${i}] has a tool_result with tool_use_id ${JSON.stringify(id)}, ` +
              `which doesn't match any tool_use in the previous assistant message.`,
          );
        }
      }
    }
    if (m.role !== "assistant") continue;
    const asked = blocks(m).filter((b) => b.type === "tool_use").map((b) => (b as { id: string }).id);
    if (asked.length === 0) continue;
    const next = messages[i + 1];
    const answered = blocks(next)
      .filter((b) => b.type === "tool_result")
      .map((b) => (b as { tool_use_id: string }).tool_use_id);
    const missing = asked.filter((id) => !answered.includes(id));
    if (next?.role !== "user" || missing.length > 0) {
      throw new Error(
        `400 invalid_request_error: tool_use ids ${JSON.stringify(missing)} have no tool_result ` +
          `in the next user message. Every tool_use must be answered.`,
      );
    }
  }
}
