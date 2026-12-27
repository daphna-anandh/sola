export type Day = { date: string; code: number; max: number; min: number; rain: number | null };
export type DestinationWeather = {
  destination: string;
  place: string; // what the weather service matched, e.g. "Goa, India"
  current: { temp: number; humidity: number | null; code: number; wind: number | null; time: string } | null;
  days: Day[]; // the service's whole forecast, in the destination's local dates
};

/** WMO weather codes (the numbers Open-Meteo returns) as an icon and a short label. */
export function describeCode(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: "☀️", label: "Clear" };
  if (code <= 2) return { icon: "🌤️", label: "Mostly clear" };
  if (code === 3) return { icon: "☁️", label: "Cloudy" };
  if (code === 45 || code === 48) return { icon: "🌫️", label: "Fog" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", label: "Drizzle" };
  if (code >= 61 && code <= 67) return { icon: "🌧️", label: "Rain" };
  if (code >= 71 && code <= 77) return { icon: "❄️", label: "Snow" };
  if (code >= 80 && code <= 82) return { icon: "🌦️", label: "Showers" };
  if (code === 85 || code === 86) return { icon: "🌨️", label: "Snow showers" };
  if (code >= 95) return { icon: "⛈️", label: "Thunderstorm" };
  return { icon: "🌡️", label: "Unknown" };
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Splits a trip's dates into what the forecast covers and what it doesn't.
 * Nothing outside the forecast window is ever filled in.
 */
export function coverage(tripStart: string, tripEnd: string, forecast: Day[]) {
  const dates = new Set(forecast.map((d) => d.date));
  const first = forecast[0]?.date;
  const last = forecast[forecast.length - 1]?.date;
  const covered = forecast.filter((d) => d.date >= tripStart && d.date <= tripEnd);
  let passed = 0;
  let later = 0;
  for (let d = tripStart, i = 0; d <= tripEnd && i < 400; d = addDays(d, 1), i++) {
    if (dates.has(d)) continue;
    if (first && d < first) passed++; else later++;
  }
  return { covered, passed, later, firstDate: first ?? "", lastDate: last ?? "" };
}
