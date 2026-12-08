/**
 * Two-animal compatibility from the traditional earthly-branch relations,
 * nudged by the animals' fixed five elements (五行).
 *
 * Score (deterministic, 0–100) = relation base + element modifier:
 *   六合 secret friends 90 · 三合 trine 82 · 同肖 same animal 70 · 平和 neutral 58 · 相害 harm 38 · 六冲 clash 28
 *   相生 generating +6 · 比和 same element +3 · 相克 overcoming −6
 * Every pair of different elements is either generating or overcoming, so the
 * modifier is never 0; relation always dominates the ordering.
 */
import { getSignById } from "./zodiac.js";

const pair = (a, b) => [a, b].sort().join("+");

const TRINES = [
  ["rat", "dragon", "monkey"],
  ["ox", "snake", "rooster"],
  ["tiger", "horse", "dog"],
  ["rabbit", "goat", "pig"],
];

const SIX_HARMONY = [
  ["rat", "ox"],
  ["tiger", "pig"],
  ["rabbit", "dog"],
  ["dragon", "rooster"],
  ["snake", "monkey"],
  ["horse", "goat"],
];

const CLASH = [
  ["rat", "horse"],
  ["ox", "goat"],
  ["tiger", "monkey"],
  ["rabbit", "rooster"],
  ["dragon", "dog"],
  ["snake", "pig"],
];

const HARM = [
  ["rat", "goat"],
  ["ox", "horse"],
  ["tiger", "snake"],
  ["rabbit", "dragon"],
  ["dog", "rooster"],
  ["monkey", "pig"],
];

export const RELATIONS = {
  six_harmony: {
    id: "six_harmony",
    name: "Secret Friends",
    hanzi: "六合",
    base: 90,
    blurb: "Secret friends: one writes the code, the other already wrote the test.",
  },
  trine: {
    id: "trine",
    name: "Trine Allies",
    hanzi: "三合",
    base: 82,
    blurb: "Trine allies: same roadmap, clean merges, no bikeshedding.",
  },
  same: {
    id: "same",
    name: "Twin Signs",
    hanzi: "同肖",
    base: 70,
    blurb: "Twin signs: same instincts, same blind spots. Add a third reviewer.",
  },
  neutral: {
    id: "neutral",
    name: "Neutral",
    hanzi: "平和",
    base: 58,
    blurb: "No strong pull either way: a calm, steady code-review pair.",
  },
  harm: {
    id: "harm",
    name: "Hidden Friction",
    hanzi: "相害",
    base: 38,
    blurb: "Hidden friction: settle it in the design doc, not in the DMs.",
  },
  clash: {
    id: "clash",
    name: "Opposites",
    hanzi: "六冲",
    base: 28,
    blurb: "Opposites: you will argue tabs vs spaces, then ship something great.",
  },
};

/** 相生: each element feeds the next. 相克: each element overcomes the next. */
const GENERATES = { Wood: "Fire", Fire: "Earth", Earth: "Metal", Metal: "Water", Water: "Wood" };
const OVERCOMES = { Wood: "Earth", Earth: "Water", Water: "Fire", Fire: "Metal", Metal: "Wood" };

export const ELEMENT_RELATIONS = {
  generating: { id: "generating", name: "Generating", hanzi: "相生", modifier: 6 },
  same: { id: "same", name: "Same element", hanzi: "比和", modifier: 3 },
  overcoming: { id: "overcoming", name: "Overcoming", hanzi: "相克", modifier: -6 },
};

const LOOKUP = new Map();
for (const group of TRINES) {
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) LOOKUP.set(pair(group[i], group[j]), "trine");
  }
}
for (const [a, b] of SIX_HARMONY) LOOKUP.set(pair(a, b), "six_harmony");
for (const [a, b] of CLASH) LOOKUP.set(pair(a, b), "clash");
for (const [a, b] of HARM) LOOKUP.set(pair(a, b), "harm");

/** Relation id for two sign ids (order does not matter). */
export function relationBetween(idA, idB) {
  if (idA === idB) return "same";
  return LOOKUP.get(pair(idA, idB)) ?? "neutral";
}

/** Element relation id for two element names (order does not matter). */
export function elementRelation(elA, elB) {
  if (elA === elB) return "same";
  if (GENERATES[elA] === elB || GENERATES[elB] === elA) return "generating";
  if (OVERCOMES[elA] === elB || OVERCOMES[elB] === elA) return "overcoming";
  return null;
}

function toSign(sign) {
  return typeof sign === "string" ? getSignById(sign.toLowerCase()) : sign;
}

/**
 * @param {object|string} a sign object (from animals.js) or id
 * @param {object|string} b sign object or id
 * @returns {{ relation: object, element: object|null, score: number }}
 */
export function compatibility(a, b) {
  const signA = toSign(a);
  const signB = toSign(b);
  if (!signA || !signB) throw new Error("Unknown sign");
  const relation = RELATIONS[relationBetween(signA.id, signB.id)];
  const elementId = elementRelation(signA.element, signB.element);
  const element = elementId ? ELEMENT_RELATIONS[elementId] : null;
  const score = Math.max(0, Math.min(100, relation.base + (element?.modifier ?? 0)));
  return { relation, element, score };
}
