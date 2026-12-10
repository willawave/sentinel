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
