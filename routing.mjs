export const MAIN_ENTRY_PARAM = "_aiolus_entry";

const mainSections = new Set([
  "#about", "#main-content", "#projects", "#research", "#publications", "#blogs",
  "#llm-rl", "#implicit-neural-representation", "#neural-architecture-design",
]);

export function mainUrl(href, baseUrl) {
  const current = new URL(href);
  const target = new URL("main", baseUrl);
  target.search = current.search;
  target.searchParams.delete(MAIN_ENTRY_PARAM);
  target.hash = current.hash;
  return target;
}

// The static /main/ entry redirects through the single source of page content.
// app.js consumes this private marker and restores the clean /main URL.
export function mainEntryUrl(href, baseUrl) {
  const current = new URL(href);
  const target = new URL(baseUrl);
  target.search = current.search;
  target.searchParams.set(MAIN_ENTRY_PARAM, "main");
  target.hash = current.hash;
  return target;
}

export function isMainLocation(href, baseUrl) {
  const current = new URL(href);
  const pathname = new URL("main", baseUrl).pathname;
  return [pathname, `${pathname}/`, `${pathname}/index.html`].includes(current.pathname)
    || current.searchParams.get(MAIN_ENTRY_PARAM) === "main"
    || mainSections.has(current.hash);
}
