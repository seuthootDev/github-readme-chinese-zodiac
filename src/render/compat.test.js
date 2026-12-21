import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getSignById } from "../lib/zodiac.js";
import { compatibility } from "../lib/compat.js";
import { renderCompatCard } from "./compat.js";
import { assertBalancedTags } from "./assert-svg.js";

function render(idA, idB, meta = {}, logins = ["alice", "bob"]) {
  const a = { login: logins[0], zodiac: getSignById(idA), source: "param" };
  const b = { login: logins[1], zodiac: getSignById(idB), source: "birthdate" };
  return renderCompatCard({ a, b, result: compatibility(a.zodiac, b.zodiac), meta });
}

for (const theme of ["cute", "classic"]) {
  describe(`renderCompatCard (${theme})`, () => {
    it("renders a balanced SVG with both animals, relation, score and one-liner", () => {
      const svg = render("rat", "ox", { theme });
      assertBalancedTags(svg);
      assert.match(svg, /^<\?xml/);
      assert.match(svg, />鼠</);
      assert.match(svg, />牛</);
      assert.match(svg, /六合/);
      assert.match(svg, /Secret Friends|SECRET FRIENDS/);
      assert.match(svg, />84<tspan/);
      assert.match(svg, /one writes the code/);
      assert.match(svg, />alice</);
      assert.match(svg, />bob</);
    });

    it("sizes the meter from the score", () => {
      const svg = render("rat", "horse", { theme });
      const fill = svg.match(/class="meter-fill" x="[\d.]+" y="\d+" width="(\d+)"/);
      assert.equal(Number(fill[1]), Math.round((150 * 22) / 100));
    });

    it("loads nothing from outside the SVG", () => {
      const svg = render("dragon", "dog", { theme });
      for (const m of svg.matchAll(/(?:href|src)="([^"]*)"/g)) {
        assert.ok(m[1].startsWith("data:") || m[1].startsWith("#"), m[1].slice(0, 40));
      }
      assert.doesNotMatch(svg, /url\((?!#|data:)/);
      assert.doesNotMatch(svg, /@import/);
    });

    it("escapes logins and keeps ids unique for twin signs", () => {
      const svg = render("pig", "pig", { theme }, ["a<b", "c&d"]);
      assertBalancedTags(svg);
      assert.match(svg, /a&lt;b/);
      assert.match(svg, /c&amp;d/);
      assert.match(svg, /同肖/);
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length);
    });

    it("shows the display name, keeping the login in the label and ids", () => {
      const a = { login: "alice", display: "A<li>ce", zodiac: getSignById("rat"), source: "param" };
      const b = { login: "bob", display: "W".repeat(32), zodiac: getSignById("ox"), source: "param" };
      const svg = renderCompatCard({ a, b, result: compatibility(a.zodiac, b.zodiac), meta: { theme } });
      assertBalancedTags(svg);
      assert.match(svg, />A&lt;li&gt;ce</);
      assert.doesNotMatch(svg, />(alice|bob)</);
      assert.match(svg, />W+…</); // too wide for its side
      assert.match(svg, /<title>A&lt;li&gt;ce \(alice, Rat\) and W{32} \(bob, Ox\):/);
      assert.match(svg, / id="azcc?-alice-rat-bob-ox-bg"/);
    });

    it("clamps width like the main card (default 480)", () => {
      assert.match(render("rat", "ox", { theme }), /<svg width="480" height="256"/);
      assert.match(render("rat", "ox", { theme, width: 9999 }), /<svg width="900" height="480"/);
      assert.match(render("rat", "ox", { theme, width: 10 }), /<svg width="240" height="128"/);
    });
  });
}
