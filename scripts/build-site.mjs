import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const entryFiles = [
  "index.html", "main/index.html", "404.html", "app.js", "routing.mjs",
  "styles.css", "logo.png", "aiolus.png", "media.mjs", "_headers",
  "diary.html", "diary.mjs", "diary.css", "diary-auth.mjs", "diary-auth.css",
];
const assetExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg", ".ico", ".woff", ".woff2", ".ttf", ".otf"]);

export function publicFiles(trackedFiles) {
  return trackedFiles.filter((filename) => entryFiles.includes(filename)
    || (filename.startsWith("assets/") && assetExtensions.has(path.extname(filename).toLowerCase()))).sort();
}

export function buildSite(directory) {
  const root = fs.realpathSync(directory);
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const files = publicFiles(tracked);
  for (const filename of entryFiles) {
    if (!files.includes(filename)) throw new Error(`Required public entry is not tracked: ${filename}`);
  }
  // Validate before touching the previous build. Never publish symlink targets,
  // authoring notes, credentials, repository metadata, or untracked previews.
  for (const filename of files) {
    const source = path.join(root, filename);
    if (!fs.lstatSync(source).isFile() || !fs.realpathSync(source).startsWith(`${root}${path.sep}`)) {
      throw new Error(`Public asset must be a regular file inside the repository: ${filename}`);
    }
  }
  const output = path.join(root, "dist");
  if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) {
    throw new Error("Refusing to replace a symlinked dist directory");
  }
  // dist is the fixed, disposable build directory, never a caller-provided path.
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output);
  for (const filename of files) {
    const destination = path.join(output, filename);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, filename), destination);
  }
  return { output, files };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const { output, files } = buildSite(root);
  console.log(`Built ${files.length} public files into ${output}`);
}
