import cuteAnimals from "../data/cute-animals.js";
import animalIcons from "../data/animal-icons.js";
import { CUTE_FONT_CSS, EMBEDDED_FONT_CSS } from "../data/embedded-fonts.js";
import { renderSticker, STICKER_INK } from "./sticker.js";
import { escapeXml, clamp } from "./text.js";
import { fitText, displayPinyin } from "./themes/cute.js";
import { resolveTheme } from "./card.js";

const WIDTH = 600;
const HEIGHT = 320;
const DEFAULT_DISPLAY_WIDTH = 480; // two people on one card: wider than the 360 single card
const SIDES = [120, 480];

const SOURCE_LABELS = { param: "by sign", birthdate: "by birth year", username: "by name-seed" };

function svgSize(width) {
  const displayWidth = clamp(Number(width) || DEFAULT_DISPLAY_WIDTH, 240, 900);
  return { displayWidth, displayHeight: Math.round((displayWidth / WIDTH) * HEIGHT) };
}

/** "alice (Rat)", or "Alice (alice, Rat)" when a display name replaces the login on the card. */
function sideLabel({ login, display, zodiac }) {
  return display ? `${display} (${login}, ${zodiac.sign})` : `${login} (${zodiac.sign})`;
}

function openSvg({ a, b, result, width }) {
  const { displayWidth, displayHeight } = svgSize(width);
  const label = `${sideLabel(a)} and ${sideLabel(b)}: ${result.relation.name}, ${result.score}/100`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${displayWidth}" height="${displayHeight}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(label)}">
  <title>${escapeXml(label)}</title>`;
}

function uidFor(prefix, a, b) {
  return `${prefix}-${a.login}-${a.zodiac.id}-${b.login}-${b.zodiac.id}`.replace(/[^a-z0-9-]/gi, "");
}

/* ───────────────────────── cute ───────────────────────── */

const INK = STICKER_INK;
const MUTED = "#b08890";
const FONT_ROUND = "Fredoka, ui-rounded, 'Segoe UI', sans-serif";
const FONT_HANZI = "ZCOOL KuaiLe, Fredoka, sans-serif";
const SPARKLE = "M10 0 Q11.5 8.5 20 10 Q11.5 11.5 10 20 Q8.5 11.5 0 10 Q8.5 8.5 10 0Z";

function sparkle(x, y, size, fill) {
  return `<path d="${SPARKLE}" transform="translate(${x} ${y}) scale(${size / 20})" fill="${fill}"/>`;
}

function cuteSide(side, cx) {
  const { zodiac } = side;
  const c = zodiac.cuteColors;
  const hanzi = escapeXml(zodiac.hanzi || zodiac.earthlyBranch || "");
  const def = cuteAnimals[zodiac.id];
  const scale = 1.05;
  const login = fitText(side.display || side.login, 17, 200);
  const sub = `${zodiac.element} · ${SOURCE_LABELS[side.source] || SOURCE_LABELS.username}`;
  return `<g class="side side-${escapeXml(zodiac.id)}">
    <text x="${cx}" y="196" text-anchor="middle" font-size="170" fill="${c.mid}" font-family="${FONT_HANZI}">${hanzi}</text>
    <g class="character" transform="translate(${cx - 60 * scale} 66) scale(${scale})">${def ? renderSticker(def) : ""}</g>
    <g transform="translate(${cx - 72} 204)">
      <rect width="144" height="28" rx="14" fill="#ffffff" stroke="${INK}" stroke-width="2.5"/>
      <text x="72" y="19.5" text-anchor="middle" fill="${INK}" font-size="14" font-family="${FONT_ROUND}"><tspan fill="${c.accent}" font-size="16" font-family="${FONT_HANZI}">${hanzi}</tspan> ${escapeXml(displayPinyin(zodiac.pinyin))} · “${escapeXml(zodiac.sign.toLowerCase())}”</text>
    </g>
    <text x="${cx}" y="256" text-anchor="middle" fill="${INK}" font-size="17" font-weight="600" font-family="${FONT_ROUND}">${escapeXml(login)}</text>
    <text x="${cx}" y="273" text-anchor="middle" fill="${MUTED}" font-size="11" font-family="${FONT_ROUND}">${escapeXml(sub)}</text>
  </g>`;
}

function renderCuteCompat({ a, b, result, width }) {
  const ca = a.zodiac.cuteColors;
  const cb = b.zodiac.cuteColors;
  const uid = uidFor("azcc", a, b);
  const meterW = 150;
  const meterX = 300 - meterW / 2;
  const fillW = Math.round((meterW * result.score) / 100);
  const element = result.element
    ? `<text x="300" y="238" text-anchor="middle" fill="${MUTED}" font-size="12" font-family="${FONT_ROUND}">${escapeXml(`${a.zodiac.element} + ${b.zodiac.element}`)} · <tspan font-family="${FONT_HANZI}" fill="${INK}">${escapeXml(result.element.hanzi)}</tspan></text>`
    : "";
  const blurb = fitText(result.relation.blurb, 13, 540);

  return `${openSvg({ a, b, result, width })}
  <defs>
    <linearGradient id="${uid}-bg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${ca.bg}"/>
      <stop offset="100%" stop-color="${cb.bg}"/>
    </linearGradient>
    <linearGradient id="${uid}-edge" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${ca.mid}"/>
      <stop offset="100%" stop-color="${cb.mid}"/>
    </linearGradient>
    <linearGradient id="${uid}-meter" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${ca.accent}"/>
      <stop offset="100%" stop-color="${cb.accent}"/>
    </linearGradient>
    <pattern id="${uid}-dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="2" fill="${INK}" opacity="0.08"/>
    </pattern>
    <clipPath id="${uid}-clip">
      <rect x="3" y="3" width="594" height="314" rx="26"/>
    </clipPath>
    <style>
${CUTE_FONT_CSS}
    </style>
  </defs>

  <rect x="3" y="3" width="594" height="314" rx="26" fill="url(#${uid}-bg)"/>
  <g clip-path="url(#${uid}-clip)">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${uid}-dots)"/>
    <text x="300" y="40" text-anchor="middle" fill="${MUTED}" font-size="13" font-weight="600" letter-spacing="2" font-family="${FONT_ROUND}">ZODIAC COMPATIBILITY</text>
    ${cuteSide(a, SIDES[0])}
    ${cuteSide(b, SIDES[1])}

    <g class="relation">
      ${sparkle(236, 66, 14, "#ffd36e")}
      ${sparkle(352, 74, 11, "#ffd36e")}
      <text x="300" y="112" text-anchor="middle" fill="${INK}" font-size="42" font-family="${FONT_HANZI}">${escapeXml(result.relation.hanzi)}</text>
      <text x="300" y="138" text-anchor="middle" fill="${MUTED}" font-size="13" font-weight="600" letter-spacing="1" font-family="${FONT_ROUND}">${escapeXml(result.relation.name.toUpperCase())}</text>
      <text class="score" x="300" y="190" text-anchor="middle" fill="${INK}" font-size="40" font-weight="600" font-family="${FONT_ROUND}">${result.score}<tspan fill="${MUTED}" font-size="15" font-weight="400">/100</tspan></text>
      <rect x="${meterX}" y="203" width="${meterW}" height="12" rx="6" fill="#ffffff" stroke="${INK}" stroke-width="2"/>
      <rect class="meter-fill" x="${meterX}" y="203" width="${fillW}" height="12" rx="6" fill="url(#${uid}-meter)" stroke="${INK}" stroke-width="2"/>
      ${element}
    </g>

    <text class="blurb" x="300" y="302" text-anchor="middle" fill="${INK}" font-size="13" font-family="${FONT_ROUND}">${escapeXml(blurb)}</text>
  </g>
  <rect x="3" y="3" width="594" height="314" rx="26" fill="none" stroke="url(#${uid}-edge)" stroke-width="3"/>
</svg>`;
}

/* ───────────────────────── classic ───────────────────────── */

const FONT_BRUSH = "Ma Shan Zheng, ZCOOL XiaoWei, Noto Serif SC, Songti SC, serif";
const GOLD = "#c9a227";

function classicSide(side, cx, uid) {
  const { zodiac } = side;
  const colors = zodiac.colors;
  const icon = animalIcons[zodiac.id];
  const cy = 98;
  const watermark = icon
    ? `<mask id="${uid}-${zodiac.id}-${cx}" maskUnits="userSpaceOnUse" x="${cx - 80}" y="${cy - 80}" width="160" height="160">
      <image href="${icon}" x="${cx - 80}" y="${cy - 80}" width="160" height="160" preserveAspectRatio="xMidYMid meet"/>
    </mask>
    <rect x="${cx - 80}" y="${cy - 80}" width="160" height="160" fill="${colors.accent}" opacity="0.16" mask="url(#${uid}-${zodiac.id}-${cx})"/>`
    : "";
  const login = fitText(side.display || side.login, 22, 190);
  return `<g class="side side-${escapeXml(zodiac.id)}">
    ${watermark}
    <circle cx="${cx}" cy="${cy}" r="58" fill="${colors.accent}" opacity="0.06"/>
    <circle cx="${cx}" cy="${cy}" r="64" fill="none" stroke="${colors.accent}" stroke-width="1.2" opacity="0.4"/>
    <text x="${cx}" y="${cy + 30}" text-anchor="middle" fill="#ffffff" font-size="80" opacity="0.9" font-family="${FONT_BRUSH}">${escapeXml(zodiac.hanzi)}</text>
    <text x="${cx}" y="196" text-anchor="middle" fill="${colors.accent}" font-size="26" letter-spacing="1" font-family="${FONT_BRUSH}">${escapeXml(zodiac.sign.toUpperCase())} <tspan fill="#ffffff" opacity="0.7" font-size="22">${escapeXml(zodiac.earthlyBranch)}</tspan></text>
    <text x="${cx}" y="232" text-anchor="middle" fill="${colors.text}" font-size="22" font-family="${FONT_BRUSH}">${escapeXml(login)}</text>
    <text x="${cx}" y="256" text-anchor="middle" fill="${colors.muted}" font-size="15" opacity="0.7" font-family="${FONT_BRUSH}">${escapeXml(`${zodiac.element} · ${SOURCE_LABELS[side.source] || SOURCE_LABELS.username}`)}</text>
  </g>`;
}

function renderClassicCompat({ a, b, result, width }) {
  const ca = a.zodiac.colors;
  const cb = b.zodiac.colors;
  const uid = uidFor("azc", a, b);
  const meterW = 150;
  const meterX = 300 - meterW / 2;
  const fillW = Math.round((meterW * result.score) / 100);
  const corner = (x, y, dx, dy) =>
    `<path d="M${x},${y + dy * 14} L${x},${y} L${x + dx * 14},${y}" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity="0.7"/>`;
  const element = result.element
    ? `<text x="300" y="242" text-anchor="middle" fill="${ca.muted}" font-size="16" opacity="0.85" font-family="${FONT_BRUSH}">${escapeXml(`${a.zodiac.element} · ${b.zodiac.element}  ${result.element.hanzi}`)}</text>`
    : "";
  // Ma Shan Zheng's Latin is far narrower than Fredoka's: measure the 17px line at 10px
  const blurb = fitText(result.relation.blurb, 10, 500);

  return `${openSvg({ a, b, result, width })}
  <defs>
    <linearGradient id="${uid}-bg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${ca.bg1}"/>
      <stop offset="50%" stop-color="#0c0507"/>
      <stop offset="100%" stop-color="${cb.bg1}"/>
    </linearGradient>
    <linearGradient id="${uid}-shade" x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#080304" stop-opacity="0.75"/>
    </linearGradient>
    <linearGradient id="${uid}-meter" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${ca.bar}"/>
      <stop offset="100%" stop-color="${cb.bar}"/>
    </linearGradient>
    <clipPath id="${uid}-clip">
      <rect width="${WIDTH}" height="${HEIGHT}" rx="4"/>
    </clipPath>
    <style>
${EMBEDDED_FONT_CSS}
    </style>
  </defs>

  <g clip-path="url(#${uid}-clip)">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${uid}-bg)"/>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${uid}-shade)"/>
    <rect x="10" y="10" width="580" height="300" fill="none" stroke="${GOLD}" stroke-width="1.25" opacity="0.55"/>
    <rect x="14" y="14" width="572" height="292" fill="none" stroke="${GOLD}" stroke-width="0.5" opacity="0.28"/>
    ${corner(18, 18, 1, 1)}
    ${corner(582, 18, -1, 1)}
    ${corner(18, 302, 1, -1)}
    ${corner(582, 302, -1, -1)}

    ${classicSide(a, SIDES[0], uid)}
    ${classicSide(b, SIDES[1], uid)}

    <g class="relation">
      <text x="300" y="104" text-anchor="middle" fill="#ffffff" font-size="54" opacity="0.92" font-family="${FONT_BRUSH}">${escapeXml(result.relation.hanzi)}</text>
      <text x="300" y="136" text-anchor="middle" fill="${GOLD}" font-size="20" letter-spacing="0.5" font-family="${FONT_BRUSH}">${escapeXml(result.relation.name)}</text>
      <text class="score" x="300" y="196" text-anchor="middle" fill="#f7f0e0" font-size="48" font-family="${FONT_BRUSH}">${result.score}<tspan fill="${ca.muted}" font-size="20" opacity="0.8">/100</tspan></text>
      <rect x="${meterX}" y="210" width="${meterW}" height="7" fill="#f7f0e0" opacity="0.1"/>
      <rect class="meter-fill" x="${meterX}" y="210" width="${fillW}" height="7" fill="url(#${uid}-meter)"/>
      <rect x="${meterX}" y="210" width="${fillW}" height="1.5" fill="#ffffff" opacity="0.18"/>
      ${element}
    </g>

    <g opacity="0.85" aria-hidden="true">
      <circle cx="52" cy="285" r="11" fill="none" stroke="${GOLD}" stroke-width="1.1"/>
      <text x="52" y="289" text-anchor="middle" fill="${GOLD}" font-size="12" font-family="${FONT_BRUSH}">印</text>
    </g>
    <!-- Ma Shan Zheng Latin runs ~0.3em per glyph, so measure at 10px for the 17px line -->
    <text class="blurb" x="72" y="291" fill="${GOLD}" font-size="17" opacity="0.9" font-family="${FONT_BRUSH}">${escapeXml(blurb)}</text>
  </g>
</svg>`;
}

/**
 * Compatibility card for two developers.
 * @param {{ a: { login: string, display?: string, zodiac: object, source?: string },
 *   b: { login: string, display?: string, zodiac: object, source?: string },
 *   result: { relation: object, element: object|null, score: number }, meta?: { width?: number, theme?: string } }} input
 */
export function renderCompatCard({ a, b, result, meta = {} }) {
  const input = { a, b, result, width: meta.width };
  return resolveTheme(meta.theme) === "classic" ? renderClassicCompat(input) : renderCuteCompat(input);
}
