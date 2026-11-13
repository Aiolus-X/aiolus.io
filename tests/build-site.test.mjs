import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { buildSite, entryFiles } from "../scripts/build-site.mjs";

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aiolus-build-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: root });
  const write = (name, content = name) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
  };
  entryFiles.forEach((name) => write(name));
  return { root, write, track: () => execFileSync("git", ["add", "."], { cwd: root }) };
}

test("deployment includes tracked runtime assets, not private source or untracked previews", (t) => {
  const { root, write, track } = fixture(t);
  for (const name of ["assets/RIPO.PNG", "assets/fonts/site.woff2", "assets/icons.svg", "README.md", "assets/photo.prompt.md", "assets/results.json", ".env", ".dev.vars", "server/diary.mjs", "migrations/0001_diary.sql", "functions/api/diary/[[path]].js", "wrangler.toml", ".github/workflows/deploy.yml", "tests/example.mjs"]) write(name);
  track();
  write("assets/unpublished-preview.png");
  const { output, files } = buildSite(root);
  assert.deepEqual(files, [...entryFiles, "assets/RIPO.PNG", "assets/fonts/site.woff2", "assets/icons.svg"].sort());
  for (const name of files) assert.equal(fs.readFileSync(path.join(output, name), "utf8"), name);
  for (const name of [".env", ".dev.vars", "server", "functions", "migrations", "wrangler.toml", ".git/config", "README.md", "assets/photo.prompt.md", "assets/results.json", "assets/unpublished-preview.png", ".github", "tests"]) {
    assert.equal(fs.existsSync(path.join(output, name)), false, name);
  }
});

test("rebuilding removes stale generated output", (t) => {
  const { root, write, track } = fixture(t);
  track();
  const { output } = buildSite(root);
  write("dist/stale-private-note.txt", "must not be published");
  buildSite(root);
  assert.equal(fs.existsSync(path.join(output, "stale-private-note.txt")), false);
});

test("missing tracked entry fails without destroying the last build", (t) => {
  const { root, write, track } = fixture(t);
  track();
  write("dist/last-good.txt");
  fs.unlinkSync(path.join(root, "index.html"));
  assert.throws(() => buildSite(root), /ENOENT/);
  assert.equal(fs.existsSync(path.join(root, "dist/last-good.txt")), true);
});

test("an untracked required entry cannot silently disappear from deployment", (t) => {
  const { root } = fixture(t);
  assert.throws(() => buildSite(root), /Required public entry is not tracked/);
});

test("symlinked assets cannot expose other files", (t) => {
  const { root, write, track } = fixture(t);
  write("private.txt", "private data");
  fs.mkdirSync(path.join(root, "assets"));
  fs.symlinkSync("../private.txt", path.join(root, "assets/leak.png"));
  track();
  assert.throws(() => buildSite(root), /regular file inside the repository/);
});

test("a symlinked output directory is rejected without touching its target", (t) => {
  const { root, write, track } = fixture(t);
  track();
  write("keep/data.txt", "keep");
  fs.symlinkSync("keep", path.join(root, "dist"));
  assert.throws(() => buildSite(root), /symlinked dist/);
  assert.equal(fs.readFileSync(path.join(root, "keep/data.txt"), "utf8"), "keep");
});
