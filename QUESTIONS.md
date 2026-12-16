# This holds the open questions. These are things that came up and didn't get resolved, or we want to check later.

## Lesson 01 - First API call
- [X] _Could we have used another model instead of Anthropic?_
Yes. Everything you learned in Lesson 1 carries over to any LLM API, whether it’s another vendor’s hosted model or an open-weight model you run yourself with Ollama or vLLM. Tokens, input vs. output pricing, max_tokens, stop reasons and stateless calls all work the same way. What changes from model to model:

**The tokenizer.** The same prompt produces a different token count, which is one more reason to measure rather than estimate.
**The price model.** A hosted model bills per token. An open model is “free” per token, but you pay for the GPU and the ops work. At Sentinel’s volume (a few calls an hour), hosted is far cheaper in total.
**Tool-calling reliability.** This is the one that matters from Lesson 2 on. Agents live or die on whether the model calls the right tool with valid arguments. Smaller open models are noticeably weaker at that.
**The request shape.** Field names and response formats differ between vendors. The concepts don’t.

- [X] _Could we have used Python instead of TypeScript?_
Yes. Anthropic has an official Python SDK, and most agent tutorials and frameworks are Python-first. Python wouldn’t have been easier for you, though:

**One language across the stack.** Your dashboard is Angular, so it’s TypeScript. The shared/ folder exists so the agent and the dashboard use the same types. A RiskDecision type defined once gets checked on both sides. With Python you’d define it twice and keep the two copies in sync.
**Your clients’ stacks.** The businesses you’ll sell to more likely have JavaScript or TypeScript developers who can maintain what you hand over.
**Setup friction is a wash.** Python has its own: virtual environments, pip vs. uv vs. poetry. You’d have traded pnpm puzzles for venv puzzles.
**The framework exists in both.** LangGraph, which you’ll use in Lesson 11, has a JS version.

- [X] _Instead of stateless calls, can we use memories similar to how Claude Code uses memories?_
Memory doesn't replace stateless calls; it's built on them. Claude Code loads CLAUDE.md and memory files into the prompt each session, so the model still sees only what's sent. Memory means sending a few chosen facts instead of the whole history, which keeps per-call cost flat. The risk is retrieving the wrong thing. Built in L09 (typed state) and L12 (SQL Connect + similarity retrieval).

- [X] _What would 30 turns actually cost? Measure it in Lesson 03._
Measured in L03 with `FORCE_TOOL=1`: each call added ~615 input tokens, call 30 cost 17x call 1, and 30 calls cost $0.030 vs. ~$0.0016 capped at `MAX_TURNS = 6`.
- [X] _When should I use `countTokens` before sending vs. `usage` (L04)_
`usage` (the `in=`/`out=` numbers) is the receipt: what a call actually cost, known only after you've paid. `countTokens` is a pre-flight check: it measures a request's input size *before* you send it. In L04 every check was after the fact (`in=632` revealed the `[object Object]` bug; 19k tokens showed up only once the 150-job run had been paid for). Use `countTokens` when the input size varies with the data, e.g., a job list that can be 7 or 150 jobs, so code can split or trim before spending. Still to try in code: wire it in when batching (L20).

## Lesson 02 - First tool
- [X] _What exactly is in call 2's `messages`?_
`[0] user` question → `[1] assistant` call 1's content (the `tool_use` block) → `[2] user` the `tool_result`. `tools`, `system` and `model` are top-level parameters, not messages, but they're resent on every call too.
- [X] _Why is `max_tokens` dangerous in the middle of a `tool_use`?_
The cap can cut off the `input` JSON, leaving a call that looks valid but is missing arguments. Treat `stop_reason: max_tokens` as a failure and never run that tool call.
- [X] _The model doesn't know today's date. It worked out "tomorrow = Tue Dec 8" from NWS period names. Pass the run date explicitly (L04)._
Done in L04: `system` prompt carries `Today is <weekday>, <date>`. Without it the model still inferred the date from forecast labels, but only after call 1, and not at all if NWS is down.
- [ ] _When should I force `tool_choice` (`any` / `{type: "tool"}`) instead of `auto`? (L05 structured output)_
Partly answered in L05: not needed for the final answer. Sending the schema with the request (`output_config.format`) shapes the answer and leaves the model free to call `get_forecast` first. Still open for tools themselves. (L14)
- [ ] _In run B the model asked "which London?" instead of guessing. How do we make ambiguity a scored behavior? (L06 evals, L10 wrong assumptions)_

## Lesson 02.5 - Loop vs. fake model
- [X] _The fake model ignores what I send back (NWS said "Sunny," it said "Rain likely"). Does real Claude read an `is_error` tool result and change course? (L03)_
Yes. With NWS down, Claude retried once, then told the user it couldn't get a forecast and refused to guess. That's a model choice, though, so `MAX_ERRORS` enforces it in code.
- [ ] _When the turn limit hits, the last `tool_use` is left unanswered in `messages`. Does that matter if a run is resumed later? (L09 typed state)_
- [X] _What's the right `MAX_TURNS` for Sentinel? Pick it from the 30-turn cost measurement. (L03)_
6: a normal run with one retry is 3 calls, × 2 for headroom. A runaway capped at 6 costs ~$0.0016 vs. $0.030 at 30. Revisit in L04 when `list_jobs` makes normal runs longer.
- [ ] _`tsx` runs code with type errors; only the editor or `pnpm typecheck` catches them. Add typecheck to CI. (L07)_

## Lesson 03 - Agent loop by hand
- [X] _Haiku 5.5 replies start with a `thinking` block (empty text, long `signature`). My loop pushes `reply.content` back unchanged, which is required. What's in it, and does it count toward cost? (L08 tracing, L20 cost)_
Partly answered in L04: thinking is billed as output tokens and comes out of the same `max_tokens` budget as the answer. It was ~$0.0028 of a $0.0033 run, and at 2,000 (and later 8,000 with ~150 jobs) it used the entire budget. Can thinking be capped separately? (L20)
- [ ] _The turn limit is checked before the model call, so after call 30 the tools still ran (a 31st NWS request) and that result was never sent. Should the check also run before tools? (L09 typed state)_
- [ ] _Retrying a failed NWS call is a decision Claude made itself. Should retries with backoff live in code instead, before the model ever sees the error? (L15 tool hardening)_
- [ ] _Break 2 used `tool_choice: "any"` (plumbing, `FORCE_TOOL=1`) to force a tool call every turn. When would Sentinel force a tool on purpose? (L05)_
- [X] _The question is hardcoded in `loop.ts`. Take it from the command line or from seed jobs. (L04)_
L04: the jobs now come from seed data; the question is still hardcoded. Revisit when the dashboard asks questions (L13).

## Lesson 04 - Second tool + reasoning
- [ ] _Jobs are added and finished during the day. Each hourly run gets a fresh snapshot, but a reschedule approved hours after the run could act on a job that already moved. Re-check the job right before acting. (L10 stale plans, L13 approvals)_
- [ ] _I want detailed per-job output, even for low-risk jobs, because it adds value for customers. At 150+ jobs, do it with a short structured verdict per job turned into text by code (L05), or by batching calls per city/day (L20)._
Partly answered in L05: every job now gets a structured verdict and reason. Not re-tested at 150+ jobs.
- [ ] _Most risk checks are arithmetic (`35 < 40°F`, wind > 20 mph). Should code apply the thresholds and the model only judge borderline cases and write the explanation? (L05, L10)_
- [ ] _Order test not run: with a large job list, does putting the question before vs. after the data change the answer? (L07, once the scorer can measure it)_
- [ ] _Compare preloaded jobs vs. the `list_jobs` tool on the same question: calls, tokens, cost, accuracy. The tool is one line away in `real-model.ts`. (L14 tool choice)_
- [ ] _`MAX_TURNS = 6` still fits: a normal run is 2 calls. Revisit when runs include reschedules (L10)._

## Lesson 05 - Structured output
- [ ] _J-103 came back moderate, high, then moderate across three runs of the same question. Which is correct, and how many runs does it take to trust a verdict? (L06 evals)_
- [ ] _One J-103 reason used Thursday night's low to judge a Thursday 7 AM pour. The tool returns 12-hour periods, so the model guesses morning temperatures. Would an hourly forecast fix it? (L06 to measure, L14 for the tool)_
- [ ] _When a report is rejected, the loop just stops. Should it send the error back and let the model try once more? (L15 tool hardening)_
- [ ] _`findJobProblems()` doesn't catch the same job reported twice, possibly with two different levels. (L06)_

## Parked terms
- [X] **agents**: add to GLOSSARY in L03, linked to the hand-built loop.
- [X] **workflows**: add in L03, contrasted with agents (which steps are fixed code vs. model decisions).
- [X] **context window**, **hard vs. soft context failure** (from L00): add in L04 with the 200-jobs break.
- [ ] **tool_choice** (from L00): L05 didn't need it. Add in L14 (tool choice).
