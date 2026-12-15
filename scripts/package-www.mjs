import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

// The public product page displays the same tax-inclusive price as the hosted checkout.
// There are no database, session, billing or storage bindings in the static build.
const price = process.env.RISONIX_PRICE_DISPLAY;
if (!price || !/^\d+,\d\d € IVA inclusa$/.test(price)) throw Error("Set RISONIX_PRICE_DISPLAY to the verified public price");
registerHooks({
  resolve(id, context, next) {
    if (id !== "cloudflare:workers") return next(id, context);
    const code = "export const env = " + JSON.stringify({ RISONIX_PRICE_DISPLAY: price });
    return { url: "data:text/javascript," + encodeURIComponent(code), shortCircuit: true };
  },
});
const root = resolve("dist/client");
const out = resolve("dist/www");
const site = "https://www.kreluna.it";
const { default: worker } = await import(pathToFileURL(resolve("dist/server/index.js")).href);
const env = { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };

await rm(out, { recursive: true, force: true });
await cp(root, out, { recursive: true, filter(file) {
  const name = relative(root, file);
  return !name.split("/").some(part => part.startsWith(".") || part === "node_modules") &&
    !/(?:\.map$|^wrangler\.|^vinext-client-entry-manifest\.json$|^_worker\.js)/.test(name);
} });

const editorial = ["", "/de", "/en", "/es", "/fr"].flatMap(lang => [
  lang ? lang + "/projects" : "/progetti", lang + "/velvet-table", lang + "/citybeam/prenota",
]).concat(["/en/velvet-table/restaurants", "/en/velvet-table/restaurants/founding-100",
  "/risonix", "/risonix/privacy", "/risonix/termini", "/risonix/rimborsi"]);
for (const path of [...editorial, "/robots.txt", "/sitemap.xml"]) {
  const html = editorial.includes(path);
  const accept = html ? "text/html" : path.endsWith("xml") ? "application/xml" : "text/plain";
  const request = new Request(site + path, { headers: { accept } });
  const result = await worker.fetch(request, env, ctx);
  const content = await result.text();
  if (result.status !== 200 || result.headers.has("set-cookie") ||
      !result.headers.get("content-type")?.includes(accept) ||
      (html && (!content.includes("<h1") || !content.includes("/prisma/inner-v1.css") || !content.includes("</html>"))) ||
      (!html && !content.includes(site)) || (path === "/risonix" && !content.includes(price))) {
    throw Error("Incomplete or unsafe page " + path);
  }
  const file = join(out, path + (html ? ".html" : ""));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
const home = await readFile(join(out, "index.html"), "utf8");
if (!home.includes('class="pr-scenes"') || !home.includes('rel="canonical" href="' + site + '"')) throw Error("Wrong homepage");
await copyFile("deploy/www-worker.mjs", join(out, "_worker.js"));
// Fingerprinted bundles and artwork are served directly from the Pages CDN.
await writeFile(join(out, "_routes.json"), JSON.stringify({
  version: 1, include: ["/*"],
  exclude: ["/_next/static/*", "/prisma/*", "/fonts/*", "/assets/*", "/citybeam/ny-d020/*"],
}));
const files = await readdir(out, { recursive: true, withFileTypes: true });
console.log("www.kreluna.it", files.filter(f => f.isFile() && f.name.endsWith(".html")).length, "pagine HTML");
for (const file of files) {
  if (file.isSymbolicLink() || (file.isFile() && !/^(?:_headers|_redirects|.+\.(?:html|css|js|avif|ico|jpe?g|png|svg|txt|webmanifest|woff2|webp|xml|json))$/.test(file.name))) throw Error("Unexpected asset " + file.name);
}
