# Sentinel

**An AI agent that catches weather problems in a job schedule before the crews roll out.**

Sentinel watches the forecast for every scheduled job, decides which jobs are at risk, proposes a reschedule, and drafts customer notices. Nothing reaches a customer or changes the schedule until a person approves it.

Built for weather-sensitive operations: roofing, ag spraying, concrete, construction, and field service.

> **Status:** in active development, built in public one lesson at a time.
> Currently on **Lesson 5 of 24**. See [LESSONS.md](LESSONS.md) for the build log.
>
> **Working today:** the agent reads seed jobs, fetches live NWS forecasts, and returns a risk level and reason for each job as validated JSON.

---

## What it does

1. **Perceive:** reads the job schedule and National Weather Service forecasts for each job site.
2. **Reason:** checks each job against its weather limits (wind, rain, temperature) and explains the risk in plain language.
3. **Plan:** proposes new dates that respect crew capacity, travel, and customer priority.
4. **Act, with approval:** drafts customer notices and schedule changes for a dispatcher to approve.
5. **Remember:** learns from what dispatchers approve or change.

## Roadmap

| Milestone | Lessons | Outcome |
| --- | --- | --- |
| M1 · Hand-built agent | 1–4 | Hand-built agent loop that explains which jobs are at risk |
| M2 · Evaluated | 5–8 | Evaluation suite: scored against historical weather in CI, with tracing |
| M3 · Plans, remembers, asks | 9–13 | Planning, memory, and an Angular approval dashboard |
| M4 · Hardened tools | 14–16 | Tools as MCP servers, with validation and safe retries |
| M5 · Production | 17–20 | Deployed, scheduled, logged, red-teamed, and cost-tuned |
| M6 · Ship and sell | 21–24 | Public demo, eval report, and case study |

Each lesson is tagged (`lesson-01`, `lesson-02`, ...) so you can see how the system was built step by step.

## Tech stack

- **Agent:** Node.js + TypeScript, Claude via the Anthropic API
- **Data:** National Weather Service API (api.weather.gov), Firebase SQL Connect
- **Dashboard:** Angular, NgRx Signals, Angular Material, Tailwind (from Lesson 13)
- **Hosting:** Firebase Hosting, Google Cloud Run

## Run it locally

**Prerequisites:** Node.js 24 (see `.nvmrc`), pnpm 10 (`corepack enable pnpm`), and an Anthropic API key from the [Claude Console](https://platform.claude.com/settings/keys).

```bash
git clone https://github.com/willawave/sentinel.git
cd sentinel/agent
pnpm install
cp ../.env.example ../.env   # add your ANTHROPIC_API_KEY
pnpm check-risk              # test the report validator (no API calls)
pnpm loop                    # run the agent on the seed jobs (about $0.003)
```

## Data and safety

- Uses only seed data and public NWS forecasts. No real customer data.
- API keys live in `.env`, which is never committed.
- Any action that reaches a customer requires human approval.

## License

MIT. See [LICENSE](LICENSE).

## About

Built by Bradley Biehl, [WillaWave LLC](https://willawave.com), Omaha, NE. Senior software engineer and former Air Force weather officer, building production AI agents for operations teams.
