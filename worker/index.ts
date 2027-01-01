// Cloudflare Worker: serves the API. Static files in dist/ are served by
// Cloudflare before this runs (see wrangler.jsonc).
export function handleRequest(request: Request): Response {
  const { pathname } = new URL(request.url);

  if (pathname === "/api/health") {
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Not found" }, { status: 404 });
}

export default {
  fetch: handleRequest,
} satisfies ExportedHandler;
