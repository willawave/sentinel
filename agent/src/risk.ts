import { z } from "zod";

// Lesson 5 · YOUR FILE. You write the schema and the validator.
//
// THE SPEC (what the rest of Sentinel needs from the model):
//   An object with one key, `risks`: a list with one entry per job. Each entry has:
//     jobId   text, e.g. "J-103"
//     level   exactly one of: "low", "moderate", "high"
//     reason  text, one sentence
//
// ZOD SYNTAX, using a different example:
//   const StormReport = z.object({
//     station: z.string(),
//     hailSize: z.enum(["pea", "quarter", "baseball"]),
//     spotters: z.array(z.object({ name: z.string() })),
//   });
//   const result = StormReport.safeParse(someUnknownValue); // never throws
//   if (result.success) { result.data } else { result.error.message }

// 1. Your schema. Replace z.unknown() with the spec above.

export enum JobRiskEnum {
  LOW = "low",
  MODERATE = "moderate",
  HIGH = "high",
}

export type RiskReport = {
  risks: {
    jobId: string;
    level: JobRiskEnum;
    reason: string;
  }[];
};

const JobRiskSchema = z.object({
  jobId: z.string(),
  level: z.enum(JobRiskEnum),
  reason: z.string(),
});

export const RiskReportSchema: z.ZodType<RiskReport> = z.object({
  risks: z.array(JobRiskSchema),
});

// Plumbing: the only two things your validator may return.
export type ParseResult =
  | { ok: true; report: RiskReport }
  | { ok: false; error: string };

// 2. Your validator. The model's final reply goes in as plain text.
//    Either a report you trust comes out, or the reason you don't. It must never throw.
export function parseRisks(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (err: unknown) {
    return { ok: false, error: `Not JSON: ${String(err)}` };
  }
  const result = RiskReportSchema.safeParse(data);
  if (result.success) {
    return { ok: true, report: result.data };
  } else {
    return { ok: false, error: result.error.message };
  }
}

export function findJobProblems(
  report: RiskReport,
  scheduledIds: string[],
): string[] {
  const reportedIds = report.risks.map((r) => r.jobId);

  const invented = reportedIds.filter((id) => !scheduledIds.includes(id));
  const missing = scheduledIds.filter((id) => !reportedIds.includes(id));

  return [
    ...invented.map((id) => `${id} is not on the schedule`),
    ...missing.map((id) => `${id} has no verdict`),
  ];
}
