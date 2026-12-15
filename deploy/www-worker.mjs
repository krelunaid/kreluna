// The existing Site owns sign-in, storage, checkout, order state and licence issuance.
const main = "https://www.kreluna.it";
const services = "https://kreluna-ecosistema.andreagadducci.chatgpt.site";
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
const browserRoutes = new Set([
  "/signin-with-chatgpt", "/signout-with-chatgpt",
  "/citybeam/pratica", "/citybeam/gestione", "/risonix/acquista", "/risonix/account",
  "/risonix/conferma", "/risonix/control", "/api/risonix/downloads/mac", "/api/risonix/downloads/windows",
]);
const forms = new Set(["/api/launch-waitlist", "/api/velvet-waitlist", "/api/citybeam/requests"]);
const hooks = new Set(["/api/citybeam/webhook", "/api/risonix/webhook"]);
const devices = new Set(["/api/risonix/v1/licenses/activate", "/api/risonix/v1/licenses/heartbeat"]);
const error = status => Response.json({ error: "unavailable" }, { status, headers: privateHeaders });

async function api(request, url, path) {
  if (url.origin !== main) return error(403);
  const health = path === "/api/risonix/v1/health";
  if (!health && !forms.has(path) && !hooks.has(path) && !devices.has(path)) return error(404);
  if (request.method !== (health ? "GET" : "POST")) return error(405);
  const origin = request.headers.get("origin");
  if (origin && origin !== main) return error(403);
  const headers = new Headers({ Accept: "application/json" });
  if (!health) {
    if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type") || "")) return error(415);
    headers.set("Content-Type", "application/json");
  }
  if (hooks.has(path)) {
    const signature = request.headers.get("stripe-signature");
    if (!signature) return error(400);
    headers.set("stripe-signature", signature);
  }
  // Forward only the original bytes and the signature when applicable. Never
  // relay browser cookies, authentication headers, URL parameters or redirects.
  try {
    const reply = await fetch(services + path, {
      method: request.method, headers, body: request.body, redirect: "manual", cache: "no-store",
    });
    if (!reply.headers.get("content-type")?.includes("application/json") ||
        (reply.status >= 300 && reply.status < 400)) return error(502);
    return new Response(reply.body, {
      status: reply.status, headers: { ...privateHeaders, "Content-Type": "application/json" },
    });
  } catch {
    return error(502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "");
    const read = request.method === "GET" || request.method === "HEAD";
    if (read && browserRoutes.has(path)) {
      return new Response(null, { status: 302, headers: { ...privateHeaders, Location: services + path + url.search } });
    }
    if (path.startsWith("/api/")) return api(request, url, path);
    if (!read) return error(405);
    if (path === "/marketplace") return Response.redirect(url.origin + "/", 302);
    if (path === "/robots.txt" && url.origin !== main)
      return new Response("User-agent: *\nDisallow: /\n", { headers: privateHeaders });
    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    if (url.origin !== main || path === "/risonix") response.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (response.headers.get("content-type")?.includes("text/html")) response.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  },
};
