import type Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import { addDays, COMPANY_TZ, todayISO } from "../dates.ts";

// Lesson 4 · PLUMBING (Claude wrote this; you don't need to edit it).
//
// The second tool. Same two halves as get_forecast:
//   1. DEFINITION (listJobsTool): only the model reads it.
//   2. IMPLEMENTATION (listJobs): only your loop runs it.
// Data comes from seed files only (never real client data).
//
//   pnpm loop             -> 10 seed jobs (data/jobs.seed.json)
//   JOBS=big pnpm loop    -> 200 generated jobs (Lesson 4 break)

export const listJobsTool: Anthropic.Tool = {
  name: "list_jobs",
  description:
    "List the company's scheduled outdoor jobs between two dates (inclusive). Each job has an id, " +
    "customer, service type, city, lat/lon, date, start time, duration, and notes. The result also " +
    "includes the weather limits for each service type. Use it to find which jobs to check against " +
    "the forecast.",
  input_schema: {
    type: "object",
    properties: {
      start_date: { type: "string", description: "First date to include, YYYY-MM-DD.", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
      end_date: { type: "string", description: "Last date to include, YYYY-MM-DD.", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    },
    required: ["start_date", "end_date"],
    additionalProperties: false,
  },
};

export interface Job {
  id: string;
  customer: string;
  service: string;
  description: string;
  city: string;
  lat: number;
  lon: number;
  date: string; // YYYY-MM-DD, company time zone
  startTime: string; // HH:MM local
  durationHours: number;
  notes: string;
}

interface SeedJob extends Omit<Job, "date"> {
  dayOffset: number;
}
interface SeedFile {
  company: string;
  jobs: SeedJob[];
  weatherLimits: Record<string, string>;
}

const seed = JSON.parse(readFileSync(new URL("../data/jobs.seed.json", import.meta.url), "utf8")) as SeedFile;

export interface JobList {
  company: string;
  timeZone: string;
  range: { start: string; end: string };
  count: number;
  jobs: Job[];
  weatherLimits: Record<string, string>;
}

export function listJobs(startDate: string, endDate: string): JobList {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(startDate) || !iso.test(endDate)) {
    throw new Error(`Dates must be YYYY-MM-DD; got start_date=${startDate}, end_date=${endDate}`);
  }
  if (startDate > endDate) {
    throw new Error(`start_date ${startDate} is after end_date ${endDate}`);
  }
  const all = process.env.JOBS === "big" ? bigJobs(200) : seedJobs();
  const jobs = all.filter((j) => j.date >= startDate && j.date <= endDate);
  return {
    company: seed.company,
    timeZone: COMPANY_TZ,
    range: { start: startDate, end: endDate },
    count: jobs.length,
    jobs,
    weatherLimits: seed.weatherLimits,
  };
}

function seedJobs(): Job[] {
  const today = todayISO();
  return seed.jobs.map(({ dayOffset, ...rest }) => ({ ...rest, date: addDays(today, dayOffset) }));
}

// ---- Lesson 4 break: 200 realistic-looking jobs, same every run (seeded random) ----

const CITIES: Array<[string, number, number]> = [
  ["Omaha, NE", 41.2565, -95.9345],
  ["Lincoln, NE", 40.8136, -96.7026],
  ["Council Bluffs, IA", 41.2619, -95.8608],
  ["Papillion, NE", 41.1544, -96.0422],
  ["Bellevue, NE", 41.1544, -95.9146],
  ["Fremont, NE", 41.4333, -96.4981],
  ["Elkhorn, NE", 41.2861, -96.2364],
];
const SERVICES: Array<[string, string]> = [
  ["roofing", "Reshingle, asphalt architectural"],
  ["roofing", "Storm-damage repair"],
  ["concrete", "Driveway replacement"],
  ["concrete", "Patio pour"],
  ["exterior_paint", "Trim and door paint, cold-weather latex"],
  ["holiday_lights", "Roofline holiday lighting"],
  ["gutters", "Seamless gutter replacement"],
  ["tree_work", "Dead tree removal"],
];
const NAMES = ["Anderson", "Becker", "Chavez", "Dvorak", "Eriksen", "Fischer", "Garcia", "Hansen", "Iverson", "Jensen",
  "Kowalski", "Larsen", "Meyer", "Novak", "Olson", "Peterson", "Quinn", "Ramirez", "Schmidt", "Thompson", "Urban", "Vogel",
  "Wagner", "Yoder", "Zimmerman"];
const NOTES = [
  "Gate code on file. Dog in backyard; customer will keep it inside.",
  "Customer works from home and asked for minimal noise before 9.",
  "Materials delivered yesterday, stacked by garage.",
  "HOA requires work to end by 5 pm.",
  "Tight driveway; park trailer on street.",
  "Customer is flexible on date if weather is bad.",
  "Repeat customer. Prefers text over phone calls.",
  "Steep pitch, harnesses required.",
];

function bigJobs(n: number): Job[] {
  let s = 42; // mulberry32: tiny seeded PRNG, so the 200 jobs are identical every run
  const rand = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const today = todayISO();
  return Array.from({ length: n }, (_, i) => {
    const [city, lat, lon] = pick(CITIES);
    const [service, description] = pick(SERVICES);
    return {
      id: `J-${2001 + i}`,
      customer: `${pick(NAMES)} residence`,
      service,
      description,
      city,
      lat,
      lon,
      date: addDays(today, Math.floor(rand() * 4)), // today .. +3 days (the forecast's range)
      startTime: pick(["07:00", "07:30", "08:00", "09:00", "10:00", "13:00"]),
      durationHours: 3 + Math.floor(rand() * 6),
      notes: pick(NOTES),
    };
  });
}
