import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler from "./profile.js";

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;

function createRes() {
  return {
    statusCode: 200,
    body: null,
    setHeader() {},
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

async function callWithUpstream(status, body) {
  globalThis.fetch = async () =>
    new Response(body, { status, headers: { "content-type": "application/json" } });
  const res = createRes();
  await handler(
    { method: "GET", url: "/api/profile?username=octocat", headers: { host: "localhost" } },
    res,
  );
  return res;
}

describe("api/profile errors", () => {
  let logged;

  beforeEach(() => {
    delete process.env.DEMO_PROFILE;
    delete process.env.LOCAL_DEV;
    logged = [];
    console.error = (...args) => logged.push(args.join(" "));
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
  });

  it("returns a short message for an unknown user", async () => {
    const res = await callWithUpstream(404, JSON.stringify({ message: "Not Found" }));
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "GitHub user not found" });
  });

  it("returns the short rate-limit text without upstream JSON", async () => {
    const raw = JSON.stringify({
      message: "API rate limit exceeded for 192.0.2.1. (But here's the good news...)",
      documentation_url: "https://docs.github.com/rest/overview/rate-limits-for-the-rest-api",
    });
    const res = await callWithUpstream(403, raw);
    assert.equal(res.statusCode, 429);
    assert.deepEqual(res.body, { error: "GitHub rate limit reached — try again later" });
    assert.ok(!JSON.stringify(res.body).includes("API rate limit exceeded"));
    assert.ok(logged.some((line) => line.includes("GitHub API error (403)")));
  });
});
