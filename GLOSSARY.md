# The rule is that a term only goes in once there's code in the repo that uses it, and each entry links to that commit.

**agents:** Systems where LLMs dynamically direct their own processes and tool usage, maintaining control over how they accomplish tasks.
**input/output tokens:** What you send vs. what the model writes. They’re priced separately; on Haiku 5.5, output costs 5× input.
**max_tokens:** A hard cap on output length. Hitting it gives `stop_reason: max_tokens`.
**stateless API:** A stateless API does not store any information about client sessions between requests, so each request must include all necessary data such as authentication tokens or context, making every interaction independent and self-contained. This design improves scalability and reliability because servers can handle any request without relying on stored session data.
**stop reason:** Why generation ended: `end_turn` (finished) or `max_tokens` (cut off).
**token:** The unit a model reads and writes, about 2.5-3 per English word on Haiku 5.5, and it varies by model. Meausure it with `usage`; don't estimate from word counts.
**workflows:** Systems where LLMs and tools are orchestrated through predefined code paths.
