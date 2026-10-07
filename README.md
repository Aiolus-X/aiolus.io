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
- The GitHub source repository is private. The public site uses `https://aiolus.io/` for the introduction and `https://aiolus.io/main` for the main content.
- `.github/workflows/deploy-cloudflare.yml` tests, builds, and publishes on each push to `main`; it also supports manual dispatch. GitHub stores the source; GitHub Pages is no longer required, so the repository can remain private while the website stays public.
- Deployment credentials live only in GitHub Actions secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Do not commit tokens or place them in public files.
- `node scripts/build-site.mjs` recreates the disposable `dist/` directory from tracked site entry files and tracked image/font assets. Untracked portrait previews, authoring notes, scripts, tests, repository metadata, and credential files are excluded. Add an approved asset to Git before publishing it.
- `404.html` gives unknown paths a real 404 response instead of falling back to the intro page.

## Mobile loading

- `media.mjs` activates the portrait only when the main view opens, and the planet/intro wordmark only when the intro opens. The early image preloads follow the same view selection.
- The portrait has 480/768/1024px WebP variants (about 19–65 KB), selected with responsive image hints. The original PNG and lossless copy are retained. Branding and six PNG research/project figures use pixel-identical lossless WebP copies; links still open the original figures.
- Optimized image filenames include their content hash. `_headers` gives only those files immutable caching; changing an image produces a new URL, so updates do not get stuck behind the cache.
- To regenerate image copies locally, install Pillow and run `python3 scripts/optimize-images.py`, then update the references in `index.html` using `assets/optimized/manifest.json`. Commit the generated variants and manifest. CI checks the file hashes, portrait byte budgets, preload selection, and deferred-loading behavior.
- `/main` keeps its existing static entry, but its redirect is inline and does not wait for a JavaScript module request.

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
