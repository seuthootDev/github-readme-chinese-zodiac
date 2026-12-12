import animals from "../data/animals.js";
import lunarNewYear from "../data/lunar-new-year.js";

/** Order: Rat … Pig. Year formula: (year - 4) % 12 → Rat at 1984, 1996, … */
const ANIMAL_ORDER = [
  "rat",
  "ox",
  "tiger",
  "rabbit",
  "dragon",
  "snake",
  "horse",
  "goat",
  "monkey",
  "rooster",
  "dog",
  "pig",
];

function hashString(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Animal year for a birthdate: a date before that year's Lunar New Year
 * (src/data/lunar-new-year.js, 1920–2050) counts as the previous animal year.
 * Years outside the table fall back to Feb 4 (立春) as the boundary.
 */
function animalYearFromBirthdate(birthdate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate ?? "");
  if (!match) return null;
  let year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  // Round-trip so impossible dates (1995-02-31, 1995-04-31) are rejected
  if (new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day) return null;
  const [newYearMonth, newYearDay] = (lunarNewYear[year] ?? "02-04").split("-").map(Number);
  if (month < newYearMonth || (month === newYearMonth && day < newYearDay)) year -= 1;
  return year;
}

export function getAllSigns() {
  return animals;
}

export function getSignById(id) {
  return animals.find((s) => s.id === id) ?? null;
}

export function signFromBirthYear(year) {
  if (!Number.isFinite(year)) return null;
  const idx = ((year - 4) % 12 + 12) % 12;
  return getSignById(ANIMAL_ORDER[idx]);
}

export function signFromBirthdate(birthdate) {
  const year = animalYearFromBirthdate(birthdate);
  if (year == null) return null;
  return signFromBirthYear(year);
}

/** Deterministic animal when birthdate is omitted. */
export function signFromUsername(username) {
  const idx = hashString(username.toLowerCase()) % ANIMAL_ORDER.length;
  return getSignById(ANIMAL_ORDER[idx]);
}

/**
 * Check user-supplied sign= / birthdate= before resolving.
 * Returns a short error message for the card, or null when both are fine (or absent).
 */
export function validateZodiacParams({ birthdate, sign } = {}) {
  if (sign != null && sign !== "" && !getSignById(String(sign).toLowerCase())) {
    const shown = String(sign).slice(0, 12);
    return `Unknown sign "${shown}" — use rat, ox, tiger, … pig`;
  }
  if (birthdate != null && birthdate !== "" && !signFromBirthdate(birthdate)) {
    return "birthdate must be a real date in YYYY-MM-DD";
  }
  return null;
}

export function resolveZodiac({ username, birthdate, sign } = {}) {
  if (sign) {
    const forced = getSignById(String(sign).toLowerCase());
    if (forced) return { zodiac: forced, source: "param" };
  }
  const fromBirth = signFromBirthdate(birthdate);
  if (fromBirth) return { zodiac: fromBirth, source: "birthdate" };
  return { zodiac: signFromUsername(username || "guest"), source: "username" };
}

export function seededRandom(seed) {
  let state = hashString(String(seed)) || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
