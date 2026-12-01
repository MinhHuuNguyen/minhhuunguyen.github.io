import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const page of ["src/pages/blog/[id].tsx", "src/pages/en/blog/[id].tsx"]) {
  test(`${page} sets twitter tags and a default og image`, () => {
    const source = readFileSync(page, "utf8");
    for (const name of ["twitter:title", "twitter:description", "twitter:image"]) assert.ok(source.includes(name), name);
    assert.ok(source.includes("og-default.jpg"));
  });
}
