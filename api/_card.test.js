import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseCacheSeconds } from "./card.js";

describe("parseCacheSeconds", () => {
  it("keeps the 4 hour default when missing", () => {
    assert.equal(parseCacheSeconds(null), 14400);
    assert.equal(parseCacheSeconds(undefined), 14400);
    assert.equal(parseCacheSeconds(""), 14400);
  });

  it("keeps the default for non-numeric values", () => {
    assert.equal(parseCacheSeconds("abc"), 14400);
  });

  it("never goes below the default", () => {
    assert.equal(parseCacheSeconds("60"), 14400);
  });

  it("accepts values inside the range", () => {
    assert.equal(parseCacheSeconds("43200"), 43200);
  });

  it("caps at one day", () => {
    assert.equal(parseCacheSeconds("999999"), 86400);
  });
});
