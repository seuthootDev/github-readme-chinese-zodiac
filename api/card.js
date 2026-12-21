import {
  fetchGitHubProfile,
  fetchActivity,
  friendlyErrorMessage,
} from "../src/lib/github.js";
import { resolveZodiac, validateZodiacParams } from "../src/lib/zodiac.js";
import { normalizeUsername } from "../src/lib/username.js";
import { calculateStats } from "../src/lib/stats.js";
import { dailyForecast } from "../src/lib/forecast.js";
import { yearMarkFor } from "../src/lib/ganzhi.js";
import { renderZodiacCard, resolveTheme } from "../src/render/card.js";

export function sendSvg(res, svg, cacheSeconds = MIN_CACHE_SECONDS) {
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader(
    "Cache-Control",
    `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}`,
  );
  res.status(200).send(svg);
}

export function sendErrorSvg(res, status, message) {
  // Safety net: one 14px line fits ~60 chars inside the 600px card
  let text = String(message);
  if (text.length > 60) text = `${text.slice(0, 59)}…`;
  text = escapeAttr(text);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="600" height="300" xmlns="http://www.w3.org/2000/svg">
  <rect width="600" height="300" rx="16" fill="#141018"/>
  <text x="40" y="140" fill="#f0a0a0" font-size="20" font-family="Georgia, serif">Zodiac card error</text>
  <text x="40" y="175" fill="#c8b8c0" font-size="14" font-family="Georgia, serif">${text}</text>
</svg>`;
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(status).send(svg);
}

export default async function handler(req, res) {
  // Allow HEAD — some proxies (incl. Camo probes) use it
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const username = normalizeUsername(url.searchParams.get("username"));
    const birthdate = url.searchParams.get("birthdate") || undefined;
    const sign = url.searchParams.get("sign") || undefined;
    const role = sanitizeText(url.searchParams.get("role"), 40);
    const name = sanitizeText(url.searchParams.get("name"), 32);
    const width = parseWidth(url.searchParams.get("width"));
    const glow = parseFlag(url.searchParams.get("glow"));
    const theme = resolveTheme(url.searchParams.get("theme"));
    const cacheSeconds = parseCacheSeconds(url.searchParams.get("cache_seconds"));

    if (!username) {
      return sendErrorSvg(res, 400, "Missing ?username= parameter");
    }
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
      return sendErrorSvg(res, 400, "Invalid GitHub username");
    }
    const paramError = validateZodiacParams({ birthdate, sign });
    if (paramError) {
      return sendErrorSvg(res, 400, paramError);
    }

    const [profile, activity] = await Promise.all([
      fetchGitHubProfile(username),
      fetchActivity(username),
    ]);
    if (role) profile.role = role;
    if (name) profile.name = name;

    const { zodiac, source } = resolveZodiac({
      username: profile.username,
      birthdate,
      sign,
    });
    // Stats values from GitHub; which 3 bars show comes from the zodiac sign
    const stats = calculateStats(profile);
    const svg = renderZodiacCard({
      profile,
      zodiac,
      stats,
      activity,
      forecast: dailyForecast({
        username: profile.username,
        signId: zodiac.id,
        languages: profile.languages,
      }),
      meta: { source, width, glow, theme, yearMark: yearMarkFor(zodiac.id) },
    });

    return sendSvg(res, svg, cacheSeconds);
  } catch (err) {
    const status = err.statusCode || 500;
    console.error("[card]", err.message || err);
    return sendErrorSvg(res, status, friendlyErrorMessage(err));
  }
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Display text from a query param: no control characters, trimmed, at most maxLen long. */
export function sanitizeText(value, maxLen) {
  if (value == null || value === "") return "";
  return String(value)
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLen);
}

/** Optional ?width=240..900 (default handled in renderer = 360). */
export function parseWidth(value) {
  if (value == null || value === "") return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(240, Math.min(900, Math.round(n)));
}

const MIN_CACHE_SECONDS = 14400; // 4 hours (default)
const MAX_CACHE_SECONDS = 86400; // 1 day

/** Optional ?cache_seconds=14400..86400 — can only lengthen the default cache. */
export function parseCacheSeconds(value) {
  if (value == null || value === "") return MIN_CACHE_SECONDS;
  const n = Number(value);
  if (!Number.isFinite(n)) return MIN_CACHE_SECONDS;
  return Math.max(MIN_CACHE_SECONDS, Math.min(MAX_CACHE_SECONDS, Math.round(n)));
}

/** Optional ?glow=1 — twinkle/halo on the large hanzi only (default off). */
function parseFlag(value) {
  if (value == null || value === "") return false;
  const v = String(value).trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}
