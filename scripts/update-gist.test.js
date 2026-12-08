import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

for (const [input, value, expected] of [
  ["INPUT_SIGN", "pigg", 'Unknown sign "pigg" — use rat, ox, tiger, … pig'],
  ["INPUT_BIRTHDATE", "1995-02-31", "birthdate must be a real date in YYYY-MM-DD"],
]) {
  test(`rejects invalid ${input} before fetching the username or updating a Gist`, () => {
    const script = new URL("./update-gist.js", import.meta.url);
    const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
      globalThis.fetch = () => { throw new Error("unexpected GitHub request"); };
      await import(${JSON.stringify(script.href)});
    `], {
      encoding: "utf8",
      env: { INPUT_GH_TOKEN: "test", INPUT_GIST_ID: "test", [input]: value },
    });
    assert.equal(result.status, 1);
    assert.equal(result.stderr.trim(), expected);
    assert.equal(result.stdout, "");
  });
}

test("accepts a valid mixed-case sign and proceeds to the GitHub request", () => {
  const script = new URL("./update-gist.js", import.meta.url);
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval", `
    globalThis.fetch = () => { throw new Error("unexpected GitHub request"); };
    await import(${JSON.stringify(script.href)});
  `], {
    encoding: "utf8",
    env: { INPUT_GH_TOKEN: "test", INPUT_GIST_ID: "test", INPUT_SIGN: "Pig", INPUT_BIRTHDATE: "1995-02-28" },
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /unexpected GitHub request/);
  assert.doesNotMatch(result.stderr, /Unknown sign|birthdate must be/);
});
