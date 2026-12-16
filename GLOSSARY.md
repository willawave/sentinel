# Glossary

A term only goes in once there's code in the repo that uses it. Terms are grouped by the lesson that introduced them, and each lesson heading links to that lesson's tag. When a later lesson deepens a term, add a "(revisited)" line under that lesson instead of moving the original.

## Lesson 01: First API call ([code](https://github.com/willawave/sentinel/tree/lesson-01))

- **input/output tokens:** What you send vs. what the model writes. They're priced separately; on Haiku 5.5, output costs 5× input.
- **max_tokens:** A hard cap on output length. Hitting it gives `stop_reason: max_tokens`.
- **stateless API:** Claude keeps no memory between calls; the `messages` array is everything the model sees, so you resend history every turn.
- **stop reason:** Why generation ended: `end_turn` (finished) or `max_tokens` (cut off).
- **token:** The unit a model reads and writes, about 2.5–3 per English word on Haiku 5.5, and it varies by model. Measure it with `usage`; don't estimate from word counts.

## Lesson 00: Concepts (no tag; terms land with the [Lesson 02 code](https://github.com/willawave/sentinel/tree/lesson-02))

- **content blocks:** A message's `content` is an array of typed blocks (`text`, `tool_use`, `tool_result`, ...). Select blocks by `type`, never by position. In `index.ts`: `first.content.find((b) => b.type === "tool_use")`.
- **tool_use / tool_result:** The model's request to run a tool (in an `assistant` message) and your code's answer (in the next `user` message; there is no "tool" role). Call 2 resends both.
- **tool_use_id:** Pairs each `tool_result` with the `tool_use` it answers. With parallel calls, every result goes back in one `user` message.
- **is_error:** Marks a `tool_result` as a failed call, so the model can recover instead of your process crashing. Lesson 02 run C: NWS 404 → `is_error: true` → the model explained the US-only limit.

## Lesson 02: First tool ([code](https://github.com/willawave/sentinel/tree/lesson-02))

- **tool definition:** `name` + `description` + `input_schema`. It's all the model ever sees of a tool; the implementation (`getForecast()`) runs only in your code. The definition and the tool-use system prompt cost ~620 input tokens per call whether or not the tool is used.
- **input_schema:** A JSON Schema for the tool's arguments (`type`, `properties`, `required`, `minimum`/`maximum`). It shapes what the model writes but guarantees nothing at runtime: `input` arrives typed `unknown`, so code still checks it.
- **tool description:** A prompt that tells the model when and how to use the tool, and its limits. Remove it and obvious calls still work (Omaha), but edge cases fail: without "US only," the model called NWS for London and got a 404.
- **stop reason (revisited):** `tool_use` means the model wrote a request and stopped. Nothing has run yet; your code runs the tool and calls the model again.

## Lesson 02.5: Loop vs. fake model ([code](https://github.com/willawave/sentinel/tree/lesson-02.5))

- **agent loop:** A `while` loop in my code: send the conversation to the model → if it asks for a tool, run it and add the result → send again. In `loop.ts`, the model never runs anything; every `getForecast()` call and every `break` is my code.
- **turn limit:** A hard cap on model calls (`MAX_TURNS = 10`), checked at the *top* of each lap so it fires before paying for another call. Hitting it logs `STOPPED` as a failure, not `DONE`. Break 1: without it, a stub that always asks ran 62 laps in 5 seconds.
- **stop reason (revisited):** The model *labels* its reply (`tool_use` = "I need something", `end_turn` = "I'm finished"). It can't stop the loop: my code reads the label and `break`s. My first loop ignored it and kept calling a model that said `end_turn`.
- **tool_result / tool_use_id (revisited):** Pushed as a `user` message with `tool_use_id: toolUse.id`. The fake model enforces the same pairing as the real API and returns a 400 if a `tool_use` goes unanswered. Break 2: an unknown tool name gets a `tool_result` with `is_error: true`, not a silent run of the wrong tool.

## Lesson 03: Agent loop by hand ([code](https://github.com/willawave/sentinel/tree/lesson-03))

- **agent:** An LLM calling tools in a loop to reach a goal, where the *model* picks the next step and *my code* enforces the limits. `loop.ts` is an agent: Claude decided to ask for Omaha and Lincoln in one turn, and to retry once when NWS failed.
- **workflow:** LLM calls and tools run along a path fixed in code. Lesson 02's `index.ts` is a workflow: exactly two calls, in the same order, every time. Use one when the steps are known in advance; it's cheaper and more predictable than an agent.
- **error budget:** A code-enforced cap on *consecutive* failed tool turns (`MAX_ERRORS = 2`), reset by any clean turn. It lets the model recover from one bad turn but not keep retrying forever. Break 1: Claude happened to give up after one retry, but that's a model choice; the budget makes the stop a guarantee.
- **turn limit (revisited):** Now `MAX_TURNS = 6` (normal run with one retry × 2). Break 2 forced a tool call every turn: each call added 615 input tokens, call 30 cost 17× call 1, and 30 calls cost $0.030 vs. ~$0.0016 capped at 6.
- **tool_result (revisited):** One `user` message per turn holds a `tool_result` for *every* `tool_use` in the reply. Answering only the first (`.find()`) got a 400 from the real API; a throw inside a tool becomes an `is_error` result (`try/catch`) instead of a crash.

## Lesson 04: Second tool + reasoning ([code](https://github.com/willawave/sentinel/tree/lesson-04))

- **context window:** Everything the model can see on one call: the `system` prompt, the tool definitions, and the whole `messages` array, up to a fixed token limit (~200k for Haiku). The model has no other memory. `in=` on each `[real model]` line is its size. Call 2 of a normal run was 6,924 tokens: system (date) + `get_forecast` definition + [1] question and jobs, [2] 7 forecast requests, [3] 7 forecasts.
- **hard vs. soft context failure:** *Hard:* the request doesn't fit the window, and the API rejects it with an error. *Soft:* it fits but is too much to work through well. Break: ~150 jobs (24k tokens, far under the limit) used all 8,000 output tokens on thinking and returned no answer and no error.
- **system prompt:** Standing context passed as a top-level `system` parameter, not a message, and resent (and paid for) on every call. Mine holds today's date, so the model reads every job with the right "today" from call 1 instead of inferring it from forecast labels.

## Lesson 05: Structured output ([code](https://github.com/willawave/sentinel/tree/lesson-05))

- **structured output:** The model's final answer as data in a shape I define, instead of prose. `realModel(messages, system, RiskReportSchema)` sends the schema with the request, and the reply comes back as JSON with a `risks` list. Code can then act on one field (`level === JobRiskEnum.HIGH`) instead of searching a paragraph for "High".
- **schema validation:** Checking data against a schema while the program runs, before trusting it. In `parseRisks()`: gate 1 is `JSON.parse` (is it JSON?), gate 2 is `RiskReportSchema.safeParse` (does it match the form?). A TypeScript type can't do this, because types disappear at run time.
- **shape vs. truth:** A schema proves the form is filled in correctly, not that what's on it is true. `J-999` passes `z.string()`; `findJobProblems()` catches it by comparing against the real schedule. Whether a verdict is *right* needs evals (L06).
