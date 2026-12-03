/**
 * Resolves Legal Hub routes so they stay inside the current workspace:
 * - "/advocate/legal-hub..." when rendered inside Advocate Panel
 * - "/legal-hub..." on the public/client site
 */
export function getLegalHubBase(pathname) {
  const path =
    pathname ??
    (typeof window !== "undefined" ? window.location.pathname : "");
  return String(path).startsWith("/advocate/legal-hub")
    ? "/advocate/legal-hub"
    : "/legal-hub";
}

export function legalHubPath(subPath = "", pathname) {
  const base = getLegalHubBase(pathname);
  if (!subPath) return base;
  if (subPath.startsWith("/legal-hub")) {
    return `${base}${subPath.slice("/legal-hub".length)}`;
  }
  return subPath.startsWith("/") ? `${base}${subPath}` : `${base}/${subPath}`;
}
