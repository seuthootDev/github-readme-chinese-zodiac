import { describe, it } from "node:test";
import assert from "node:assert/strict";
import handler from "./profile.js";

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("GET /api/profile error handling", () => {
  it("returns short message on 404 without upstream JSON", async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: false,
      status: 404,
      text: async () => '{"message":"Not Found","documentation_url":"https://docs.github.com"}',
    });

    try {
      const req = { method: "GET", url: "/api/profile?username=nonexistent-user-xyz", headers: { host: "localhost" } };
      const res = createMockRes();
      await handler(req, res);
      assert.equal(res.statusCode, 404);
      assert.deepEqual(res.body, { error: "GitHub user not found" });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("returns short rate-limit message on 403 without upstream JSON", async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: false,
      status: 403,
      text: async () => '{"message":"API rate limit exceeded for 1.2.3.4"}',
    });

    try {
      const req = { method: "GET", url: "/api/profile?username=octocat", headers: { host: "localhost" } };
      const res = createMockRes();
      await handler(req, res);
      assert.equal(res.statusCode, 429);
      assert.deepEqual(res.body, { error: "GitHub rate limit reached — try again later" });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
