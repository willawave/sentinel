# Sentinel
Weather-risk ops agent, built lesson by lesson (see LESSONS.md). One repo, tag per lesson.

## Rules
- Lessons 1–4: I write all agent code by hand. Explain, review, or answer questions — don't write or edit files in agent/.
- No frameworks until I've hand-built what they replace.
- Secrets live in .env (gitignored). Never read, print, or commit it.
- Seed data and public api.weather.gov only. No real client data.

## Layout
agent/ Node+TS agent loop · evals/ · tools/ MCP servers · dashboard/ Angular (Lesson 13+) · shared/ types