import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getAllSigns } from "../lib/zodiac.js";
import { getAnimalHanzi, getPinEmblem } from "./emblem.js";

const signs = getAllSigns();
const HAN = /\p{Script=Han}/gu;

describe("getPinEmblem", () => {
  it("renders a 5-line seal for every animal", () => {
    for (const zodiac of signs) {
      const emblem = getPinEmblem(zodiac);
      assert.equal(emblem.length, 5, zodiac.id);
      assert.equal(emblem[1].trim(), zodiac.earthlyBranch, zodiac.id);
      assert.equal(emblem[2].trim(), zodiac.hanzi, zodiac.id);
      assert.equal(emblem[4].trim(), "生肖", zodiac.id);
    }
  });

  it("keeps every bordered line pure ASCII and exactly 8 cells wide", () => {
    for (const zodiac of signs) {
      const emblem = getPinEmblem(zodiac);
      for (const index of [0, 3]) {
        const cap = emblem[index];
        assert.match(cap, /^[\x20-\x7e]+$/, `${zodiac.id} cap must be ASCII`);
        assert.equal([...cap].length, 8, `${zodiac.id} cap width`);
      }
      assert.equal(emblem[0].length, emblem[3].length, zodiac.id);
    }
  });

  it("keeps Han glyphs off bordered lines so CJK fallback width cannot warp the frame", () => {
    for (const zodiac of signs) {
      const emblem = getPinEmblem(zodiac);
      for (const index of [1, 2, 4]) {
        assert.match(
          emblem[index],
          /^ +\p{Script=Han}+$/u,
          `${zodiac.id} borderless line must be spaces + Han only`,
        );
      }
      const withoutHan = emblem.join("\n").replace(HAN, "");
      assert.match(withoutHan, /^[\x00-\x7f]*$/, `${zodiac.id} has non-ASCII outside Han`);
    }
  });

  it("gives each animal its own cap style", () => {
    const signatures = signs.map((zodiac) => {
      const emblem = getPinEmblem(zodiac);
      return `${emblem[0]}\n${emblem[3]}`;
    });
    assert.equal(new Set(signatures).size, signs.length);
  });

  it("centers the Han glyphs and the 生肖 footer under the 8-column caps", () => {
    for (const zodiac of signs) {
      const emblem = getPinEmblem(zodiac);
      assert.equal(emblem[1], `   ${zodiac.earthlyBranch}`);
      assert.equal(emblem[2], `   ${zodiac.hanzi}`);
      assert.equal(emblem[4], "  生肖");
    }
  });

  it("honors custom branch/hanzi and falls back for unknown animals", () => {
    const custom = getPinEmblem({ id: "rat", hanzi: "猫", earthlyBranch: "卯" });
    assert.equal(custom.length, 5);
    assert.match(custom[0], /^\+/);
    assert.equal(custom[1], "   卯");
    assert.equal(custom[2], "   猫");

    const fallback = getPinEmblem({ id: "unknown" });
    assert.equal(fallback.length, 5);
    assert.equal(fallback[1], "   支");
    assert.equal(fallback[2], `   ${getAnimalHanzi("unknown")}`);
    assert.equal(fallback[2], "   生");
  });
});
