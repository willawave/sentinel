import type Anthropic from "@anthropic-ai/sdk";

// Lesson 02: the first tool. A tool has two halves that never meet:
//   1. The DEFINITION (name, description, JSON schema). Only the model reads it.
//   2. The IMPLEMENTATION (a plain async function). Only our code runs it.
// The model never touches api.weather.gov. It asks us to call it by returning a tool_use block.

export const getForecastTool: Anthropic.Tool = {
  name: "get_forecast",
  description:
    "Get the official National Weather Service (NWS) forecast for a point in the United States. " +
    "Returns 12-hour forecast periods (day and night) for about the next 3 days: temperature, wind, " +
    "chance of precipitation, and a short text summary. Use it whenever the user asks about weather " +
    "or weather risk at a US location. It covers only the US and its territories; points elsewhere " +
    "return an error.",
  input_schema: {
    type: "object",
    properties: {
      lat: {
        type: "number",
        description: "Latitude in decimal degrees, e.g. 41.2565 for Omaha, NE.",
        minimum: -90,
        maximum: 90,
      },
      lon: {
        type: "number",
        description: "Longitude in decimal degrees, negative west of Greenwich, e.g. -95.9345 for Omaha, NE.",
        minimum: -180,
        maximum: 180,
      },
    },
    required: ["lat", "lon"],
    additionalProperties: false,
  },
};

// What the model gets back: a trimmed slice of the NWS response, not the raw payload.
// Every field here costs input tokens on the next call, so keep only what risk decisions need.
export interface ForecastPeriod {
  name: string; // "Tonight", "Friday", ...
  startTime: string; // ISO 8601 with the site's UTC offset
  temperatureF: number;
  wind: string; // "10 to 15 mph NW"
  precipChancePct: number | null;
  shortForecast: string;
}

export interface Forecast {
  // Lesson 4: echo the point that was asked for. NWS labels Elkhorn's grid "Omaha, NE"
  // (nearest reference city), so without this the model couldn't match results to jobs
  // and spent a whole extra turn re-fetching Omaha.
  requested: { lat: number; lon: number };
  location: string; // nearest NWS reference city, e.g. "Omaha, NE"
  office: string; // NWS forecast office, e.g. "OAX"
  generatedAt: string;
  periods: ForecastPeriod[];
}

const NWS = "https://api.weather.gov";
// NWS asks every client to identify itself; requests without a User-Agent can be refused.
const HEADERS = {
  "User-Agent": "(sentinel-agent, github.com/willawave/sentinel)",
  Accept: "application/geo+json",
};
const PERIODS_TO_KEEP = 6; // 6 x 12h = 3 days

// Just the fields we read from the two NWS endpoints.
interface PointsResponse {
  properties: {
    gridId: string;
    forecast: string;
    relativeLocation?: { properties: { city: string; state: string } };
  };
}
interface ForecastResponse {
  properties: {
    generatedAt: string;
    periods: Array<{
      name: string;
      startTime: string;
      temperature: number;
      windSpeed: string;
      windDirection: string;
      probabilityOfPrecipitation: { value: number | null };
      shortForecast: string;
    }>;
  };
}

export async function getForecast(lat: number, lon: number): Promise<Forecast> {
  // Lesson 3 Break 1: simulate an NWS outage. Run with NWS_DOWN=1 pnpm loop
  if (process.env.NWS_DOWN === "1") {
    throw new Error("NWS 503 for /points: Service Unavailable (simulated outage)");
  }

  // NWS redirects coordinates with more than 4 decimals, so round to keep it one request.
  const point = `${Number(lat.toFixed(4))},${Number(lon.toFixed(4))}`;

  // Step 1: /points maps a lat,lon to a forecast office's 2.5 km grid square.
  const meta = await nwsGet<PointsResponse>(`${NWS}/points/${point}`);
  const where = meta.properties.relativeLocation?.properties;

  // Step 2: the forecast for that grid square (URL supplied by step 1).
  const fc = await nwsGet<ForecastResponse>(meta.properties.forecast);

  return {
    requested: { lat, lon },
    location: where ? `${where.city}, ${where.state}` : point,
    office: meta.properties.gridId,
    generatedAt: fc.properties.generatedAt,
    periods: fc.properties.periods.slice(0, PERIODS_TO_KEEP).map((p) => ({
      name: p.name,
      startTime: p.startTime,
      temperatureF: p.temperature,
      wind: `${p.windSpeed} ${p.windDirection}`,
      precipChancePct: p.probabilityOfPrecipitation.value,
      shortForecast: p.shortForecast,
    })),
  };
}

async function nwsGet<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    // NWS errors come back as JSON "problem" documents with a readable `detail`.
    const problem = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(`NWS ${res.status} for ${url}: ${problem.detail ?? res.statusText}`);
  }
  return (await res.json()) as T;
}
