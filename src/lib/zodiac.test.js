import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { signFromBirthdate, validateZodiacParams } from "./zodiac.js";
import lunarNewYear, {
  LUNAR_NEW_YEAR_FIRST,
  LUNAR_NEW_YEAR_LAST,
} from "../data/lunar-new-year.js";

describe("lunar-new-year table", () => {
  it("has one entry per year from 1920 to 2050", () => {
    assert.equal(LUNAR_NEW_YEAR_FIRST, 1920);
    const years = Object.keys(lunarNewYear).map(Number);
    assert.equal(years.length, LUNAR_NEW_YEAR_LAST - LUNAR_NEW_YEAR_FIRST + 1);
    for (let y = LUNAR_NEW_YEAR_FIRST; y <= LUNAR_NEW_YEAR_LAST; y++) {
      assert.ok(lunarNewYear[y], `missing ${y}`);
    }
  });

  it("every entry is a real date between Jan 21 and Feb 20", () => {
    for (const [year, mmdd] of Object.entries(lunarNewYear)) {
      const match = /^(\d{2})-(\d{2})$/.exec(mmdd);
      assert.ok(match, `${year}: ${mmdd}`);
      const month = Number(match[1]);
      const day = Number(match[2]);
      const date = new Date(Date.UTC(Number(year), month - 1, day));
      assert.equal(date.getUTCMonth(), month - 1, `${year}-${mmdd}`);
      assert.equal(date.getUTCDate(), day, `${year}-${mmdd}`);
      const inWindow = (month === 1 && day >= 21) || (month === 2 && day <= 20);
      assert.ok(inWindow, `${year}-${mmdd} outside Jan 21 – Feb 20`);
    }
  });
});

describe("signFromBirthdate", () => {
  it("maps a real date to its animal year", () => {
    assert.equal(signFromBirthdate("1995-04-24").id, "pig");
    assert.equal(signFromBirthdate("1996-02-29").id, "rat");
  });

  it("switches animal on the real Lunar New Year date", () => {
    // [day before, day of, animal before, animal from]
    const cases = [
      ["1995-01-30", "1995-01-31", "dog", "pig"],
      ["1996-02-18", "1996-02-19", "pig", "rat"],
      ["2001-01-23", "2001-01-24", "dragon", "snake"],
      ["1985-02-19", "1985-02-20", "rat", "ox"],
      ["2024-02-09", "2024-02-10", "rabbit", "dragon"],
      ["2025-01-28", "2025-01-29", "dragon", "snake"],
      ["2050-01-22", "2050-01-23", "snake", "horse"],
    ];
    for (const [before, on, prev, next] of cases) {
      assert.equal(signFromBirthdate(before).id, prev, before);
      assert.equal(signFromBirthdate(on).id, next, on);
    }
  });

  it("uses Lunar New Year, not Feb 4, inside the table", () => {
    assert.equal(signFromBirthdate("1996-02-10").id, "pig");
    assert.equal(signFromBirthdate("2001-01-25").id, "snake");
  });

  it("falls back to Feb 4 for years outside the table", () => {
    assert.equal(LUNAR_NEW_YEAR_LAST, 2050);
    assert.equal(lunarNewYear[2060], undefined);
    assert.equal(signFromBirthdate("2060-02-03").id, "rabbit");
    assert.equal(signFromBirthdate("2060-02-04").id, "dragon");
  });

  it("rejects dates that do not exist", () => {
    assert.equal(signFromBirthdate("1995-02-31"), null);
    assert.equal(signFromBirthdate("1995-04-31"), null);
    assert.equal(signFromBirthdate("1995-02-29"), null);
    assert.equal(signFromBirthdate("1995-13-01"), null);
  });

  it("rejects other formats", () => {
    assert.equal(signFromBirthdate("04/24/1995"), null);
    assert.equal(signFromBirthdate("1995-4-24"), null);
  });
});

describe("validateZodiacParams", () => {
  it("accepts valid or missing params", () => {
    assert.equal(validateZodiacParams({}), null);
    assert.equal(validateZodiacParams({ sign: "Tiger" }), null);
    assert.equal(validateZodiacParams({ birthdate: "1995-04-24" }), null);
  });

  it("reports an unknown sign", () => {
    assert.match(validateZodiacParams({ sign: "tigr" }), /^Unknown sign "tigr"/);
  });

  it("caps a long sign in the message", () => {
    const msg = validateZodiacParams({ sign: "x".repeat(200) });
    assert.ok(msg.length < 60, msg);
  });

  it("reports an invalid birthdate", () => {
    const msg = "birthdate must be a real date in YYYY-MM-DD";
    assert.equal(validateZodiacParams({ birthdate: "04/24/1995" }), msg);
    assert.equal(validateZodiacParams({ birthdate: "1995-02-31" }), msg);
  });
});
