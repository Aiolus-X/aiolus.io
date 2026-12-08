# Aiolus personal website

A dependency-free personal research website published on Cloudflare Pages at <https://aiolus.io>.

## Preview locally

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Page URLs

- `/` is the animated introduction; entering it by click, wheel, swipe, or keyboard adds `/main` to browser history.
- `/main` opens the biography, projects, and research directly. The logo returns to `/main` without an `#about` suffix. Section navigation uses `/main#projects` and `/main#research`.
- Direct visits and refreshes are supported by `main/index.html`, a small static entry that redirects through the shared `index.html` using a private query marker. `app.js` removes that marker with `replaceState`; there is no duplicated page content or 404-based routing.
- Paths are derived from the app's URL, so the production domain (`https://aiolus.io/main`), legacy GitHub Pages project paths (`/aiolus.io/main`), and local root hosting work. Query parameters and section links survive direct visits. Back/Forward switches between the intro and main view, including interrupted entry animations.

Run the route regression tests with `node --test tests/*.test.mjs`. They also run in GitHub Actions on pushes and pull requests.

## Production deployment

- Host: Cloudflare Pages project `aiolus-io`, production branch `main`, custom domain `aiolus.io`.
- The website source can be public; private journal data is never committed here. The public site uses `https://aiolus.io/` for the introduction and `https://aiolus.io/main` for the main content.
- `.github/workflows/deploy-cloudflare.yml` tests, builds, and publishes on each push to `main`; it also supports manual dispatch. GitHub stores the source; GitHub Pages is no longer required, so the repository can remain private while the website stays public.
- Deployment credentials live only in GitHub Actions secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Do not commit tokens or place them in public files.
- `node scripts/build-site.mjs` recreates the disposable `dist/` directory from tracked site entry files and tracked image/font assets. Untracked portrait previews, authoring notes, scripts, tests, repository metadata, and credential files are excluded. Add an approved asset to Git before publishing it.
- `404.html` gives unknown paths a real 404 response instead of falling back to the intro page.

## Mobile loading

- `media.mjs` activates the portrait only when the main view opens, and the planet/intro wordmark only when the intro opens. The early image preloads follow the same view selection.
- The portrait has 480/768/912px WebP variants (about 26–60 KB), selected with responsive image hints and preserving the original aspect ratio. The supplied JPEG is retained at `assets/aiolus-new.jpg`. Branding and six PNG research/project figures use pixel-identical lossless WebP copies; links still open the original figures.
- Optimized image filenames include their content hash. `_headers` gives only those files immutable caching; changing an image produces a new URL, so updates do not get stuck behind the cache.
- To regenerate image copies locally, install Pillow and run `python3 scripts/optimize-images.py`, then update the references in `index.html` using `assets/optimized/manifest.json`. Commit the generated variants and manifest. CI checks the file hashes, portrait byte budgets, preload selection, and deferred-loading behavior.
- `/main` keeps its existing static entry, but its redirect is inline and does not wait for a JavaScript module request.

## Private diary

`/diary` is a private journal with a password dialog, manually selected dates, expandable one-line previews, inline editing/deletion, and up to nine images per entry. The Diary navigation item follows Blogs. Both English and Chinese are supported.

### Storage and security

- Cloudflare D1 (`aiolus-private-diary`, binding `DIARY_DB`) is the primary store for text, image bytes, sessions, and the durable backup queue. This is not browser-local storage, and redeployment does not erase entries. A successful save means the database transaction committed. Unsaved drafts stay in the editor, with an unload warning; they are not silently uploaded or placed in localStorage.
- The current D1 Free per-database limit is 500 MB. Images are re-encoded by the browser (longest edge at most 1600 px, at most 1 MiB each), which removes photo metadata. No R2 billing subscription was enabled. The uploaded compressed images—not original camera files—are stored and backed up. Storage/provider quota errors are surfaced rather than reported as successful saves.
- Password verification happens on the server using PBKDF2-SHA256 (100,000 rounds) and a random salt. Only `DIARY_PASSWORD_HASH`, `DIARY_PASSWORD_SALT`, and `DIARY_GITHUB_TOKEN` are stored as Cloudflare encrypted secrets. No password or token is shipped to browsers or stored in this repository.
- Sessions use a seven-day Secure / HttpOnly / SameSite=Strict cookie and hashed, revocable server-side session records. Login attempts are rate-limited by IP and globally. Every text/image endpoint requires authentication; mutation requests require the same Origin. Private responses are `no-store`; there are no public image URLs. Use **Lock diary** on shared devices.
- Production API access is restricted to `https://aiolus.io` using `DIARY_ORIGIN`; preview domains cannot open production diary data. Local tests override this origin and use only test credentials/data.
- Changing a password requires updating the salt and hash secrets, redeploying, and clearing `diary_sessions` to revoke old logins. Never put the cleartext password in deployment configuration.

### Private GitHub backup

- Repository: `Aiolus-X/Daily` (must stay private). Each backup rechecks repository privacy before sending any content. GitHub failure does not roll back a successful D1 save; the UI distinguishes cloud persistence from backup completion and offers **Retry backup**. Pending jobs also retry on the next authenticated list request.
- Files: `YYYY-MM-DD/<entry-UUID>/YYYY-MM-DD.txt`, `metadata.json`, and `01-<image-UUID>.webp` (or the uploaded raster type). The text file contains the diary body verbatim; separate UUID directories prevent same-day collisions. Changing a date moves the current backup files. Deleting an entry removes the current backup, but older Git commits retain history.
- Backups use non-force Git commits and a database lock; edits are revision-checked, save retries are idempotent, and failed/incomplete jobs remain queued. The UI reports pending/error states without exposing provider secrets.
- Recovery: the date/text/images are readable directly from a private clone of Daily. `metadata.json` retains entry IDs and timestamps for an assisted restore to D1. This first version does not include a one-click restore UI.

### Operations

- Schema: `migrations/0001_diary.sql`. Apply future additive migrations with `wrangler d1 migrations apply aiolus-private-diary --remote` before deploying code that needs them; never recreate the database during deployment.
- `functions/api/diary/[[path]].js` routes `/api/diary/*` to `server/diary.mjs`; Wrangler deploys these server-side functions alongside the static `dist/` site. Server source, migrations, secrets and local development files are excluded from the static build.
- Use ignored `.dev.vars` for local-only test hash/salt and override `DIARY_ORIGIN`. Do not use the production GitHub token in local tests. `tests/diary.test.mjs` exercises authentication, CSRF, image access, CRUD, persistence, private-repo enforcement, idempotency and failed-backup recovery with SQLite and a fake GitHub API.

## Structure

- `index.html` — site content and semantic structure
- `styles.css` — responsive layout, brand system, and transitions
- `app.js` — Canvas animations and interaction
- `routing.mjs` and `main/index.html` — clean main-page URLs and the GitHub Pages entry point
- `logo.png` and `aiolus.png` — temporary emblem and wordmark supplied for the first visual pass
- `assets/visuals/earth-horizon-v2.webp` — splash-screen orbital photograph, NASA image `ISS073-E-0118626`
- `assets/visuals/earth-clouds-v2.webp` — lower-atmosphere cloud detail, NASA image `ISS048-E-002082`
- `assets/visuals/planet-night-v3.webp` — giant planet treatment built from NASA Blue Marble `GSFC_20171208_Archive_e002130`
- The intro slogan is “Decode the Universe, Encode a New One”; the supporting line is intentionally bilingual and can be edited in `index.html`.
- `assets/branding/` — earlier brand explorations retained for reference

The introductory scene supports click, mouse wheel, upward swipe, Enter, Space, Arrow Down, and Page Down.

The biography, project, publication, email, and research-copy sections currently contain placeholders and are ready to be replaced with real content.
