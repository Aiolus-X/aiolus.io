import assert from "node:assert/strict";
import test from "node:test";
import { MAIN_ENTRY_PARAM, isMainLocation, mainEntryUrl, mainUrl } from "../routing.mjs";

for (const base of ["https://aiolus.io/", "https://aiolus-x.github.io/aiolus.io/", "http://localhost:8000/"]) {
  test(`${base}: intro remains at the root`, () => {
    assert.equal(isMainLocation(base, base), false);
    assert.equal(isMainLocation(`${base}?v=preview`, base), false);
    assert.equal(isMainLocation(`${base}index.html`, base), false);
    assert.equal(isMainLocation(`${base}main-other`, base), false);
    assert.equal(isMainLocation(`${base}main-other#unknown`, base), false);
  });

  test(`${base}: all static main entry forms resolve to the same clean route`, () => {
    for (const suffix of ["main", "main/", "main/index.html"]) {
      const href = `${base}${suffix}`;
      assert.equal(isMainLocation(href, base), true);
      assert.equal(mainUrl(href, base).href, `${base}main`);
    }
  });

  test(`${base}: direct entry round-trip preserves queries and section anchors`, () => {
    const original = `${base}main/?v=preview&utm_source=profile#research`;
    const entry = mainEntryUrl(original, base);
    assert.equal(entry.pathname, new URL(base).pathname);
    assert.equal(entry.searchParams.get(MAIN_ENTRY_PARAM), "main");
    assert.equal(isMainLocation(entry, base), true);
    const clean = mainUrl(entry, base);
    assert.equal(clean.href, `${base}main?v=preview&utm_source=profile#research`);
    assert.equal(clean.searchParams.has(MAIN_ENTRY_PARAM), false);
  });

  test(`${base}: existing section links continue to open the main content`, () => {
    for (const hash of ["#about", "#main-content", "#projects", "#research", "#llm-rl", "#implicit-neural-representation", "#neural-architecture-design"]) {
      assert.equal(isMainLocation(`${base}${hash}`, base), true);
      assert.equal(mainUrl(`${base}${hash}`, base).href, `${base}main${hash}`);
    }
    assert.equal(isMainLocation(`${base}#intro`, base), false);
    assert.equal(isMainLocation(`${base}#unknown`, base), false);
  });

  test(`${base}: internal entry flag is exact and does not leak into clean links`, () => {
    assert.equal(isMainLocation(`${base}?${MAIN_ENTRY_PARAM}=unknown`, base), false);
    const href = `${base}?lang=zh&${MAIN_ENTRY_PARAM}=main&tag=a&tag=b`;
    const clean = mainUrl(href, base);
    assert.equal(clean.searchParams.get("lang"), "zh");
    assert.deepEqual(clean.searchParams.getAll("tag"), ["a", "b"]);
    assert.equal(clean.searchParams.has(MAIN_ENTRY_PARAM), false);
  });

  test(`${base}: generated routes stay on the trusted site base`, () => {
    for (const build of [mainUrl, mainEntryUrl]) {
      const result = build("https://example.com/main?next=https%3A%2F%2Felsewhere.test#research", base);
      assert.equal(result.origin, new URL(base).origin);
      assert.ok(result.pathname.startsWith(new URL(base).pathname));
      assert.equal(result.hash, "#research");
    }
  });
}
