# This is the build log, one entry per lesson. The entry should say what you built, what broke and what you learned, in two or three sentences.

## Lesson 01 - First API call
**Built:** A TypeScript script in `agent/` that sends one prompt to Claude, then logs the reply, input and output tokens, stop reason and cost in dollars. The API key stays in `.env`, and git never sees it.
**Broke:** (1) A prompt 10% longer (95K → 105K tokens) cost 5.5× more, because Haiku reprices the whole request above 100K. (2) A bad key passes startup and only fails at the first request, with a `401 authentication_error`. With a missing `.env` node itself fails on startup. 
**Learned:** The API is stateless, so every turn resends the history and conversation cost grows with the square of the turns. 98% of a short call's cost was output, which makes max_tokens a cost control. _The AI doesn't remember anything between messages, so every time it answers, we send it the entire conversation again. The 30th message costs 30 times what the first one did._

## Lesson 02 - First tool
**Built:** A `get_forecast(lat, lon)` tool: a JSON-schema definition the model reads, plus a function that calls api.weather.gov `/points` → forecast and trims the result. `index.ts` makes one round trip (call 1 → `tool_use`, the code fetches NWS, call 2 → answer) for about $0.0005.
**Broke:** (A) Without descriptions, the Omaha call still worked and was 206 tokens cheaper. (B) With "US only" in the description, the model didn't call the tool for London and asked whether I meant London, KY. (C) Without it, the model called NWS with UK coordinates, got a 404 and recovered through `is_error`. (D) The same 404 crashed `--direct`, because that path has no `try/catch`.
**Learned:** In call 1 the model produces only a request, `get_forecast {lat, lon}` (111 tokens), and stops. My code makes the HTTP call, and the model writes the forecast in call 2. Its default is to act; the description is where a tool's limits live.
**Client version:** When Sentinel checks the weather, the AI decides it needs a forecast and writes a request for it. Sentinel's own code fetches the forecast from the National Weather Service and hands it back, so the AI never touches outside systems directly.
**Anchor:** This is like a forecaster sending an observer out for a special observation, or a test conductor directing a tester through the test steps: one asks, the other goes and measures.
