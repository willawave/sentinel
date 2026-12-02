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

- [ ] _What would 30 turns actually cost? Measure it in Lesson 03._
- [ ] _When should I use `countTokens` before sending vs. `usage` (L04)_

## Parked terms
- [ ] **agents**: add to GLOSSARY in L03, linked to the hand-built loop.
- [ ] **workflows**: add in L03, contrasted with agents (which steps are fixed code vs. model decisions).
