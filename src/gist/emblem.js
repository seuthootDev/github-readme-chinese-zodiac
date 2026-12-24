/**
 * Right-column pin emblem: 地支 + 简体生肖 in per-animal frames.
 * Branch on top, animal below — caps vary, content stays the same grammar.
 *
 * Alignment rule: bordered lines use pure ASCII only (one cell in every
 * monospace font). CJK glyphs sit on their own borderless lines, so their
 * fallback width (~1.8–2 cells, or proportional) can never warp the caps.
 */

const HANZI = {
  rat: "鼠",
  ox: "牛",
  tiger: "虎",
  rabbit: "兔",
  dragon: "龙",
  snake: "蛇",
  horse: "马",
  goat: "羊",
  monkey: "猴",
  rooster: "鸡",
  dog: "狗",
  pig: "猪",
};

/** 8-column seals: ASCII top/bottom caps (top, bottom). */
const CAPS = {
  rat: ["+------+", "+------+"],
  ox: ["#======#", "#======#"],
  tiger: ["\\------/", "/------\\"],
  rabbit: ["(......)", "(......)"],
  dragon: ["*------*", "*------*"],
  snake: ["/~~~~~~\\", "\\______/"],
  horse: ["[======]", "[======]"],
  goat: ["(------)", "(------)"],
  monkey: ["^------^", "v------v"],
  rooster: [":......:", ":......:"],
  dog: ["[######]", "[######]"],
  pig: ["{------}", "{------}"],
};

const SEAL_WIDTH = 8;
const DEFAULT_CAPS = CAPS.rat;

export function getAnimalHanzi(animalId) {
  return HANZI[animalId] || "生";
}

/** Width of a Han glyph in the seal's cell grid. */
function glyphWidth(ch) {
  return ch.codePointAt(0) >= 0x2e80 ? 2 : 1;
}

/** Center without trailing spaces; safe because the line has no borders. */
function centerInSeal(text) {
  const width = [...text].reduce((sum, ch) => sum + glyphWidth(ch), 0);
  const pad = Math.max(0, Math.floor((SEAL_WIDTH - width) / 2));
  return " ".repeat(pad) + text;
}

/** Fixed 5-line block for mergePinRows (GitHub pin preview). */
export function getPinEmblem(zodiac) {
  const hanzi = zodiac.hanzi || getAnimalHanzi(zodiac.id);
  const branch = zodiac.earthlyBranch || "支";
  const caps = CAPS[zodiac.id] || DEFAULT_CAPS;
  return [
    caps[0],
    centerInSeal(branch),
    centerInSeal(hanzi),
    caps[1],
    centerInSeal("生肖"),
  ];
}
