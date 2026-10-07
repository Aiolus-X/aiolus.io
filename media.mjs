// Activate only the images needed by the current view. Source-selection hints
// must be applied before src, otherwise a browser can fetch two portrait sizes.
export function hydrateViewAssets(view) {
  for (const element of view.querySelectorAll("[data-src], [data-href]")) {
    for (const attribute of ["sizes", "srcset", "src", "href"]) {
      const deferred = `data-${attribute}`;
      const value = element.getAttribute(deferred);
      if (value !== null) {
        element.setAttribute(attribute, value);
        element.removeAttribute(deferred);
      }
    }
  }
}
