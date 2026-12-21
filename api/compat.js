import { fetchGitHubUser, friendlyErrorMessage } from "../src/lib/github.js";
import { resolveZodiac, validateZodiacParams } from "../src/lib/zodiac.js";
import { normalizeUsername } from "../src/lib/username.js";
import { compatibility } from "../src/lib/compat.js";
import { renderCompatCard } from "../src/render/compat.js";
import { resolveTheme } from "../src/render/card.js";
import { sendSvg, sendErrorSvg, parseWidth, parseCacheSeconds, sanitizeText } from "./card.js";

const LOGIN = /^[a-zA-Z0-9-]{1,39}$/;

/** user1/name1/sign1/birthdate1 (or …2) → validated input, or { error }. */
function readSide(params, n) {
  const username = normalizeUsername(params.get(`user${n}`));
  const display = sanitizeText(params.get(`name${n}`), 32);
  const sign = params.get(`sign${n}`) || undefined;
  const birthdate = params.get(`birthdate${n}`) || undefined;
  if (!username) return { error: `Missing ?user${n}= parameter` };
  if (!LOGIN.test(username)) return { error: `Invalid GitHub username (user${n})` };
  const paramError = validateZodiacParams({ birthdate, sign });
  if (paramError) return { error: paramError.replace(/^birthdate\b/, `birthdate${n}`) };
  return { username, display, sign, birthdate };
}

/** GET /api/compat?user1=&user2=[&name1=&name2=&sign1=&sign2=&birthdate1=&birthdate2=&width=&theme=&cache_seconds=] */
export default async function handler(req, res) {
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const params = url.searchParams;
    const sides = [readSide(params, 1), readSide(params, 2)];
    const invalid = sides.find((s) => s.error);
    if (invalid) return sendErrorSvg(res, 400, invalid.error);

    const width = parseWidth(params.get("width"));
    const theme = resolveTheme(params.get("theme"));
    const cacheSeconds = parseCacheSeconds(params.get("cache_seconds"));

    const profiles = await Promise.all(sides.map((s) => fetchGitHubUser(s.username)));
    const [a, b] = sides.map((side, i) => {
      const login = profiles[i].username;
      const { zodiac, source } = resolveZodiac({
        username: login,
        birthdate: side.birthdate,
        sign: side.sign,
      });
      return { login, display: side.display, zodiac, source };
    });

    const svg = renderCompatCard({
      a,
      b,
      result: compatibility(a.zodiac, b.zodiac),
      meta: { width, theme },
    });
    return sendSvg(res, svg, cacheSeconds);
  } catch (err) {
    const status = err.statusCode || 500;
    console.error("[compat]", err.message || err);
    return sendErrorSvg(res, status, friendlyErrorMessage(err));
  }
}
