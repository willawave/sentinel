# Sentinel
Weather-risk ops agent, built lesson by lesson (see LESSONS.md). One repo, tag per lesson.

## Rules
- I write the core logic (the 20–40 lines that are the lesson's concept). Claude writes plumbing (SDK types, config, setup, clients), gives hints when I'm stuck, and reviews; it doesn't write my part unless I ask. Claude says which files are plumbing and which are mine. (Program reset, Dec 8 2026.)
- No frameworks until I've hand-built what they replace.
- Secrets live in .env (gitignored). Never read, print, or commit it.
- Seed data and public api.weather.gov only. No real client data.

## Layout
agent/ Node+TS agent loop · evals/ · tools/ MCP servers · dashboard/ Angular (Lesson 13+) · shared/ types