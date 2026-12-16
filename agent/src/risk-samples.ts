// Lesson 5 · PLUMBING (Claude wrote this; you don't need to edit it).
//
// Six replies a model could plausibly send back. Hand-written, so testing against them costs $0.
// Predict pass or fail for each one before you run `pnpm check-risk`.

export const samples: Record<string, string> = {
  A: `{"risks":[
  {"jobId":"J-101","level":"low","reason":"Dry with light wind all day."},
  {"jobId":"J-103","level":"high","reason":"35°F at pour time is below the 40°F limit."}
]}`,

  B: `**J-101 Halvorsen roofing: Low.** Dry with light wind all day.
**J-103 Ortega concrete pour: High.** 35°F at pour time is below the 40°F limit.`,

  C: `Here is the risk report you asked for:

\`\`\`json
{"risks":[{"jobId":"J-103","level":"high","reason":"35°F at pour time is below the 40°F limit."}]}
\`\`\``,

  D: `{"risks":[{"jobId":"J-101","level":"low","reason":"Dry with light wind all day."},{"jobId":"J-103","level":"hi`,

  E: `{"risks":[{"jobId":"J-103","level":"severe","reason":"35°F at pour time is below the 40°F limit."}]}`,

  F: `{"risks":[{"jobId":"J-999","level":"low","reason":"Dry with light wind all day."}]}`,
};
