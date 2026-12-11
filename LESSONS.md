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

## Lesson 02.5 - Loop vs. fake model
**Built:** `loop.ts`, an agent loop I wrote from a blank file against a scripted fake model (no API key, $0). It sends the conversation, runs the real `getForecast()` when asked, sends the result back as a `tool_result`, and stops on `end_turn` or at a 10-turn limit.
**Broke:** (1) A stub that always asks for a tool ran 62 laps and made ~124 real NWS requests in 5 seconds, until I added a turn limit checked before each call. (2) A stub asking for `get_tide_chart` made my loop silently run `getForecast()` and send a forecast back as the "tide chart," because I never checked the tool name; now an unknown name gets `is_error: true`.
**Learned:** I predicted a fake model meant NWS wouldn't be called. It was, because only the model was faked; my code makes every outside call. The model only labels its reply; my code decides when to stop.
**Client version:** The AI is an input/output system that receives and returns messages. The AI decides the weather forecasts it needs, the code then gets those forecasts from the NWS API, and the AI formulates its suggestions based on the forecast data my code gives it.
**Anchor:** The model is just another system under test that returns messages. This is like a forecaster working from model guidance: the NWS data is the guidance, the AI turns it into a recommendation, and my code runs the office around it.

## Lesson 03 - Agent loop by hand
**Built:** Swapped the fake model for real Claude (one line), then hardened my `loop.ts`: it answers *every* tool request in one `user` message, turns a thrown tool into an `is_error` result, and has three stops: `end_turn`, `MAX_TURNS = 6` and `MAX_ERRORS = 2` consecutive failed tool turns.
**Broke:** (1) Omaha + Lincoln: Claude asked for both in one reply; answering only the first got a 400 from the API. (2) NWS down: the first throw crashed the process on turn 1, so the turn limit never mattered; after `try/catch`, Claude retried once and then refused to guess. My first interlock never fired because its counter was declared inside the loop. (3) Forced a tool call every turn for 30 turns: +615 input tokens per call, call 30 cost 17× call 1, and the total ($0.030) curved upward.
**Learned:** I predicted Claude would retry until the limit; it gave up after one retry, but that's its choice, not a guarantee. The model only signals; my code decides when the loop is allowed to continue.
**Client version:** An agent loop is stopped after 6 calls, when a tool keeps failing, or when the model signals to the code it is done. The code always stops an agent loop.
**Anchor:** An agent loop's stop conditions are like when a test reaches its test exit criteria, either pass, timeout, or abort. With a "pass", the model signals to the code it has what it needs, with a "timeout" the loop isn't converging and the code shuts it down to avoid runaway costs, and with an "abort" the code stops the loop after 2 errors (which are usually NWS API errors).

