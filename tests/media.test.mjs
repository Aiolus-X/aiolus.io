import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { hydrateViewAssets } from "../media.mjs";
import { mainEntryUrl } from "../routing.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/optimized/manifest.json"), "utf8"));

function image(attributes) {
  const values = new Map(Object.entries(attributes));
  const writes = [];
  return {
    writes,
    getAttribute: (name) => values.get(name) ?? null,
    setAttribute(name, value) { writes.push([name, value]); values.set(name, value); },
    removeAttribute(name) { values.delete(name); },
  };
}

test("responsive hints are set before the deferred image URL and are not loaded twice", () => {
  const portrait = image({ "data-src": "photo.webp", "data-srcset": "small.webp 480w, photo.webp 768w", "data-sizes": "320px", alt: "Zhicheng Cai" });
  const view = { querySelectorAll: () => [portrait] };
  hydrateViewAssets(view);
  assert.deepEqual(portrait.writes.map(([name]) => name), ["sizes", "srcset", "src"]);
  assert.equal(portrait.getAttribute("data-src"), null);
  assert.equal(portrait.getAttribute("alt"), "Zhicheng Cai");
  hydrateViewAssets(view);
  assert.equal(portrait.writes.length, 3);
});

test("the intro SVG wordmark and background can load independently of main-page assets", () => {
  const background = image({ "data-src": "planet.webp" });
  const wordmark = image({ "data-href": "wordmark.webp" });
  hydrateViewAssets({ querySelectorAll: () => [background, wordmark] });
  assert.equal(background.getAttribute("src"), "planet.webp");
  assert.equal(wordmark.getAttribute("href"), "wordmark.webp");
  assert.equal(wordmark.getAttribute("data-href"), null);
});

function preloads(href) {
  const links = [], classes = [];
  const script = html.match(/<script id="entry-preloads">([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script, {
    URLSearchParams,
    window: { location: new URL(href) },
    document: {
      documentElement: { classList: { add: (name) => classes.push(name) } },
      createElement: () => ({ attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
      head: { appendChild: (link) => links.push(link) },
    },
  });
  return { links, classes };
}

test("intro preloads never download the hidden portrait", () => {
  const { links, classes } = preloads("https://aiolus.io/");
  assert.equal(links.length, 2);
  assert.ok(links.some((link) => link.href.includes("planet")));
  assert.ok(links.some((link) => link.href.includes("wordmark")));
  assert.ok(links.every((link) => !link.href.includes("portrait")));
  assert.deepEqual(classes, []);
});

test("direct and bookmarked main pages preload the same responsive portrait as the image", () => {
  for (const suffix of ["?_aiolus_entry=main", "main", "main/", "main/index.html", "#about", "#research"]) {
    const { links, classes } = preloads(`https://aiolus.io/${suffix}`);
    assert.equal(links.length, 1);
    assert.ok(links[0].href.includes("portrait"));
    assert.deepEqual(classes, ["direct-main"]);
    assert.equal(links[0].attributes.imagesrcset, html.match(/data-srcset="([^"]+)"/)[1]);
    assert.equal(links[0].attributes.imagesizes, html.match(/data-sizes="([^"]+)"/)[1]);
  }
});

test("inline main redirect preserves the tested route behavior without a network dependency", () => {
  const entry = fs.readFileSync(path.join(root, "main/index.html"), "utf8");
  assert.doesNotMatch(entry, /<script[^>]+src=|\bimport\s/);
  const script = entry.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const base of ["https://aiolus.io/", "https://aiolus-x.github.io/aiolus.io/", "http://localhost:8000/"]) {
    for (const suffix of ["main/", "main/index.html"]) {
      const original = new URL(`${base}${suffix}?v=preview&tag=a&tag=b#research`);
      let target;
      vm.runInNewContext(script, { URL, window: { location: { href: original.href, search: original.search, hash: original.hash, replace: (url) => { target = String(url); } } } });
      assert.equal(target, mainEntryUrl(original, base).href);
    }
  }
});

test("optimized assets exist, match their immutable content hashes, and respect portrait budgets", () => {
  for (const variants of Object.values(manifest)) {
    for (const variant of variants) {
      const bytes = fs.readFileSync(path.join(root, variant.src));
      const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
      assert.ok(variant.src.endsWith(`.${digest}.webp`));
      assert.equal(bytes.length, variant.bytes);
      assert.ok(html.includes(variant.src), variant.src);
    }
  }
  const portraits = manifest["assets/aiolus-new.jpg"];
  assert.deepEqual(portraits.map((v) => v.width), [480, 768, 912]);
  assert.ok(portraits.every((v) => Math.abs(v.height - v.width * 1153 / 912) <= 0.5 && v.bytes < 100_000));
});

test("scientific figures retain original links and only use lossless web copies", () => {
  for (const [original, variants] of Object.entries(manifest)) {
    if (!original.startsWith("assets/") || original === "assets/aiolus-new.jpg") continue;
    assert.ok(variants.every((v) => v.lossless));
    assert.ok(html.includes(`href="${original}"`));
    assert.ok(fs.existsSync(path.join(root, original)));
  }
});

test("GeneAgent is the third project after FLEX and presents the full genomic system", () => {
  const projectSection = html.slice(html.indexOf('<section id="projects"'), html.indexOf('<section id="research"'));
  const flexIndex = projectSection.indexOf('aria-labelledby="flex-title"');
  const geneIndex = projectSection.indexOf('aria-labelledby="geneagent-title"');
  assert.ok(flexIndex >= 0 && geneIndex > flexIndex);
  assert.match(projectSection, /id="geneagent-title">GeneAgent<\/h3>/);
  assert.match(projectSection, /FASTQ|临床基因组智能系统/);
  assert.match(projectSection, /assets\/geneagent-pipeline-v1\.webp/);
  assert.match(projectSection, /assets\/geneagent-pipeline-v1\.png/);
  assert.equal(fs.existsSync(path.join(root, "assets/geneagent-pipeline-v1.png")), true);
  assert.equal(fs.existsSync(path.join(root, "assets/geneagent-pipeline-v1.webp")), true);
});

test("immutable caching is limited to content-addressed images", () => {
  const headers = fs.readFileSync(path.join(root, "_headers"), "utf8");
  assert.match(headers, /\/assets\/optimized\/\*/);
  assert.match(headers, /max-age=31536000, immutable/);
  assert.doesNotMatch(headers, /^\/\*\s*$/m);
});
