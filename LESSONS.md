# This is the build log, one entry per lesson. The entry should say what you built, what broke and what you learned, in two or three sentences.

## Lesson 01 - First API call
**Built:** A TypeScript script in `agent/` that sends one prompt to Claude, then logs the reply, input and output tokens, stop reason and cost in dollars. The API key stays in `.env`, and git never sees it.
**Broke:** (1) A prompt 10% longer (95K → 105K tokens) cost 5.5× more, because Haiku reprices the whole request above 100K. (2) A bad key passes startup and only fails at the first request, with a `401 authentication_error`. With a missing `.env` node itself fails on startup. 
**Learned:** The API is stateless, so every turn resends the history and conversation cost grows with the square of the turns. 98% of a short call's cost was output, which makes max_tokens a cost control. _The AI doesn't remember anything between messages, so every time it answers, we send it the entire conversation again. The 30th message costs 30 times what the first one did._
