# Sentinel
Weather-risk ops agent, built lesson by lesson (see LESSONS.md). One repo, tag per lesson.

## Rules
- Claude may write agent code. I read every line, predict results before running, and must be able to explain each line. Lesson time goes to Predict / Break / Explain.
- No frameworks until I've hand-built what they replace.
- Secrets live in .env (gitignored). Never read, print, or commit it.
- Seed data and public api.weather.gov only. No real client data.

## Layout
agent/ Node+TS agent loop · evals/ · tools/ MCP servers · dashboard/ Angular (Lesson 13+) · shared/ types