import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler from "./compat.js";

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

async function call(query) {
  const res = createRes();
  await handler({ method: "GET", url: `/api/compat?${query}`, headers: { host: "localhost" } }, res);
  return res;
}

describe("api/compat", () => {
  let logged;

  beforeEach(() => {
    delete process.env.LOCAL_DEV;
    process.env.DEMO_PROFILE = "1";
    logged = [];
    console.error = (...args) => logged.push(args.join(" "));
    console.warn = () => {};
  });

  afterEach(() => {
    delete process.env.DEMO_PROFILE;
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  });

  it("renders the card for two users with forced signs", async () => {
    const res = await call("user1=@alice&user2=https://github.com/bob/&sign1=tiger&sign2=PIG&theme=classic&cache_seconds=43200");
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["Content-Type"], /image\/svg\+xml/);
    assert.match(res.headers["Cache-Control"], /max-age=43200/);
    assert.match(res.body, /六合/);
    assert.match(res.body, />alice</);
    assert.match(res.body, />bob</);
  });

  it("uses birthdate1/birthdate2 for the animals", async () => {
    // 1995-04-24 → pig, 1990-06-01 → horse: 平和 neutral
    const res = await call("user1=alice&user2=bob&birthdate1=1995-04-24&birthdate2=1990-06-01");
    assert.equal(res.statusCode, 200);
    assert.match(res.body, />猪</);
    assert.match(res.body, />马</);
    assert.match(res.body, /平和/);
  });

  it("shows name1/name2 instead of the login, per side", async () => {
    const res = await call("user1=alice&user2=bob&sign1=rat&sign2=ox&name1=Seunghoon");
    assert.equal(res.statusCode, 200);
    assert.match(res.body, />Seunghoon</);
    assert.doesNotMatch(res.body, />alice</);
    assert.match(res.body, />bob</);
    assert.match(res.body, /aria-label="Seunghoon \(alice, Rat\) and bob \(Ox\):/);
  });

  it("strips control characters from names, caps them at 32 and ignores blank ones", async () => {
    let res = await call(`user1=alice&user2=bob&sign1=rat&sign2=ox&name1=%00%1FMo%0Ana%7F&name2=${"x".repeat(50)}`);
    assert.match(res.body, />Mona</);
    assert.ok(res.body.includes(` and ${"x".repeat(32)} (bob, Ox):`));
    res = await call("user1=alice&user2=bob&name1=%20%0A");
    assert.match(res.body, />alice</);
  });

  it("errors when a user is missing or invalid", async () => {
    let res = await call("user1=alice");
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /Missing \?user2= parameter/);
    res = await call("user1=bad_name!&user2=bob");
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /Invalid GitHub username \(user1\)/);
  });

  it("validates sign and birthdate per side", async () => {
    let res = await call("user1=alice&user2=bob&sign2=cat");
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /Unknown sign &quot;cat&quot;/);
    res = await call("user1=alice&user2=bob&birthdate1=1995-02-31");
    assert.equal(res.statusCode, 400);
    assert.match(res.body, /birthdate1 must be a real date/);
  });

  it("shows the short error card, never the upstream body", async () => {
    delete process.env.DEMO_PROFILE;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "API rate limit exceeded for 192.0.2.1." }), { status: 403 });
    const res = await call("user1=alice&user2=bob");
    assert.equal(res.statusCode, 429);
    assert.match(res.body, /GitHub rate limit reached/);
    assert.doesNotMatch(res.body, /API rate limit exceeded/);
    assert.equal(res.headers["Cache-Control"], "no-store");
  });

  it("looks up each user with a single GitHub call", async () => {
    delete process.env.DEMO_PROFILE;
    const urls = [];
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      const login = String(url).split("/users/")[1];
      return new Response(JSON.stringify({ login, name: null }), { status: 200 });
    };
    const res = await call("user1=alice&user2=bob&sign1=rat&sign2=ox");
    assert.equal(res.statusCode, 200);
    assert.deepEqual(urls.sort(), [
      "https://api.github.com/users/alice",
      "https://api.github.com/users/bob",
    ]);
  });

  it("reports an unknown user", async () => {
    delete process.env.DEMO_PROFILE;
    globalThis.fetch = async () => new Response("{}", { status: 404 });
    const res = await call("user1=alice&user2=nobody");
    assert.equal(res.statusCode, 404);
    assert.match(res.body, /GitHub user not found/);
  });
});
