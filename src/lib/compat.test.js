import { describe, it } from "node:test";
import assert from "node:assert/strict";
import animals from "../data/animals.js";
import {
  compatibility,
  relationBetween,
  elementRelation,
  RELATIONS,
} from "./compat.js";

const IDS = animals.map((a) => a.id);

describe("relationBetween", () => {
  it("finds every 三合 trine pair", () => {
    const trines = [
      ["rat", "dragon", "monkey"],
      ["ox", "snake", "rooster"],
      ["tiger", "horse", "dog"],
      ["rabbit", "goat", "pig"],
    ];
    for (const [a, b, c] of trines) {
      assert.equal(relationBetween(a, b), "trine");
      assert.equal(relationBetween(b, c), "trine");
      assert.equal(relationBetween(c, a), "trine");
    }
  });

  it("finds every 六合 secret-friend pair", () => {
    for (const [a, b] of [
      ["rat", "ox"], ["tiger", "pig"], ["rabbit", "dog"],
      ["dragon", "rooster"], ["snake", "monkey"], ["horse", "goat"],
    ]) {
      assert.equal(relationBetween(a, b), "six_harmony", `${a}+${b}`);
    }
  });

  it("finds every 六冲 clash pair (opposite branches)", () => {
    for (const [a, b] of [
      ["rat", "horse"], ["ox", "goat"], ["tiger", "monkey"],
      ["rabbit", "rooster"], ["dragon", "dog"], ["snake", "pig"],
    ]) {
      assert.equal(relationBetween(a, b), "clash", `${a}+${b}`);
    }
    // Clash is always 6 branches apart
    for (let i = 0; i < 6; i++) assert.equal(relationBetween(IDS[i], IDS[i + 6]), "clash");
  });

  it("finds every 相害 harm pair", () => {
    for (const [a, b] of [
      ["rat", "goat"], ["ox", "horse"], ["tiger", "snake"],
      ["rabbit", "dragon"], ["dog", "rooster"], ["monkey", "pig"],
    ]) {
      assert.equal(relationBetween(a, b), "harm", `${a}+${b}`);
    }
  });

  it("marks the same animal and falls back to neutral", () => {
    for (const id of IDS) assert.equal(relationBetween(id, id), "same");
    assert.equal(relationBetween("rat", "tiger"), "neutral");
    assert.equal(relationBetween("ox", "dragon"), "neutral");
  });

  it("is symmetric and gives each animal 2 trine, 1 friend, 1 clash, 1 harm, 6 neutral", () => {
    for (const a of IDS) {
      const counts = {};
      for (const b of IDS) {
        assert.equal(relationBetween(a, b), relationBetween(b, a));
        if (a === b) continue;
        const r = relationBetween(a, b);
        counts[r] = (counts[r] || 0) + 1;
      }
      assert.deepEqual(counts, { trine: 2, six_harmony: 1, clash: 1, harm: 1, neutral: 6 }, a);
    }
  });
});

describe("elementRelation", () => {
  it("covers generating, same and overcoming in both directions", () => {
    assert.equal(elementRelation("Wood", "Fire"), "generating");
    assert.equal(elementRelation("Fire", "Wood"), "generating");
    assert.equal(elementRelation("Water", "Water"), "same");
    assert.equal(elementRelation("Water", "Fire"), "overcoming");
    assert.equal(elementRelation("Fire", "Water"), "overcoming");
  });
});

describe("compatibility", () => {
  it("scores relation base + element modifier", () => {
    // rat (Water) + ox (Earth): 六合 90, earth overcomes water −6
    assert.equal(compatibility("rat", "ox").score, 84);
    // dragon (Earth) + rooster (Metal): 六合 90, earth feeds metal +6
    assert.equal(compatibility("dragon", "rooster").score, 96);
    // rat (Water) + monkey (Metal): 三合 82 +6
    assert.equal(compatibility("rat", "monkey").score, 88);
    // same animal: 70 + 比和 3
    assert.equal(compatibility("pig", "pig").score, 73);
    // rat (Water) + tiger (Wood): neutral 58 +6
    assert.equal(compatibility("rat", "tiger").score, 64);
    // tiger (Wood) + snake (Fire): 相害 38 +6
    assert.equal(compatibility("tiger", "snake").score, 44);
    // rat (Water) + horse (Fire): 六冲 28 −6
    assert.equal(compatibility("rat", "horse").score, 22);
  });

  it("is deterministic, symmetric and within 0–100 for all 144 pairs", () => {
    for (const a of IDS) {
      for (const b of IDS) {
        const r = compatibility(a, b);
        assert.ok(r.score >= 0 && r.score <= 100);
        assert.equal(r.score, compatibility(b, a).score);
        assert.equal(r.relation.id, relationBetween(a, b));
        assert.ok(r.element, `element relation for ${a}+${b}`);
      }
    }
  });

  it("keeps good relations above neutral and neutral above harm/clash", () => {
    const range = {};
    for (const a of IDS) {
      for (const b of IDS) {
        const { relation, score } = compatibility(a, b);
        const cur = range[relation.id] ?? [101, -1];
        range[relation.id] = [Math.min(cur[0], score), Math.max(cur[1], score)];
      }
    }
    assert.ok(range.trine[0] > range.same[1]);
    assert.ok(range.six_harmony[0] > range.same[1]);
    assert.ok(range.same[0] > range.neutral[1]);
    assert.ok(range.neutral[0] > range.harm[1]);
    assert.ok(range.harm[0] > range.clash[1]);
  });

  it("accepts sign objects and has a short one-liner for every relation", () => {
    const [rat, ox] = animals;
    assert.equal(compatibility(rat, ox).relation.id, "six_harmony");
    for (const r of Object.values(RELATIONS)) {
      assert.ok(r.blurb.length <= 72, r.id);
      assert.match(r.hanzi, /^[一-鿿]{2}$/);
    }
  });

  it("throws on unknown signs", () => {
    assert.throws(() => compatibility("cat", "rat"));
  });
});
