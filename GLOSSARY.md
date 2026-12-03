# Glossary

A term only goes in once there's code in the repo that uses it. Terms are grouped by the lesson that introduced them, and each lesson heading links to that lesson's tag. When a later lesson deepens a term, add a "(revisited)" line under that lesson instead of moving the original.

## Lesson 01: First API call ([code](https://github.com/willawave/sentinel/tree/lesson-01))

- **input/output tokens:** What you send vs. what the model writes. They're priced separately; on Haiku 5.5, output costs 5× input.
- **max_tokens:** A hard cap on output length. Hitting it gives `stop_reason: max_tokens`.
- **stateless API:** Claude keeps no memory between calls; the `messages` array is everything the model sees, so you resend history every turn.
- **stop reason:** Why generation ended: `end_turn` (finished) or `max_tokens` (cut off).
- **token:** The unit a model reads and writes, about 2.5–3 per English word on Haiku 5.5, and it varies by model. Measure it with `usage`; don't estimate from word counts.
