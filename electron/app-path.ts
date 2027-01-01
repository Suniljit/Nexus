import path from "node:path";

/**
 * Map an app:// URL onto a file inside the web build. Returns null for anything
 * that would resolve outside it.
 */
export function resolveAppPath(root: string, url: string): string | null {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(url).pathname);
  } catch {
    return null;
  }

  const file = path.join(root, pathname === "/" ? "index.html" : pathname);
  const relative = path.relative(root, file);
  const escapes =
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative);

  return escapes ? null : file;
}
