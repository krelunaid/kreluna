import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../deploy/www-worker.mjs";

const origin = "https://www.kreluna.it";
const preview = "https://kreluna-www.pages.dev";
const services = "https://kreluna-ecosistema.andreagadducci.chatgpt.site";
const env = { ASSETS: { fetch: async req => new Response(new URL(req.url).pathname, {headers: {"content-type": "text/html"}}) } };
const get = url => worker.fetch(new Request(url), env);
const post = (url, headers = {}, body = "{}") => worker.fetch(new Request(url, {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body,
}), env);

test("only the production domain is indexable and has the usual robots.txt", async () => {
  for (const path of ["/", "/en", "/citybeam/prenota", "/risonix/termini", "/progetti", "/robots.txt"]) {
    const result = await get(origin + path);
    assert.equal(await result.text(), path);
    assert.equal(result.headers.has("x-robots-tag"), false);
    assert.match((await get(preview + path)).headers.get("x-robots-tag"), /noindex/);
  }
  assert.match(await (await get(preview + "/robots.txt")).text(), /Disallow: \//);
});

test("private flows open only the original Site, keeping the return path", async () => {
  for (const path of ["/citybeam/pratica?lang=en","/citybeam/gestione","/risonix/account","/risonix/acquista","/signin-with-chatgpt?return_to=%2Frisonix%2Faccount"]) {
    const response = await get(origin + path);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), services + path);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  }
});

test("anonymous submissions never pass cookies, identity or arbitrary headers", async t => {
  const mock = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, services + "/api/citybeam/requests");
    assert.equal(opts.redirect, "manual");
    assert.deepEqual([...opts.headers.keys()], ["accept", "content-type"]);
    assert.equal(await new Response(opts.body).text(), "{}");
    return Response.json({ ok: true }, {status: 201, headers: { "Set-Cookie": "ignored" }});
  });
  const result = await post(origin + "/api/citybeam/requests?foo=discard", {
    origin, cookie: "session=test", authorization: "test", "oai-authenticated-user-id": "test",
  });
  assert.equal(result.status, 201);
  assert.equal(result.headers.has("set-cookie"), false);
  assert.equal(mock.mock.callCount(), 1);
});

test("reject preview submissions, cross-origin writes, unsigned events and unlisted services locally", async t => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  assert.equal((await post(preview + "/api/velvet-waitlist")).status, 403);
  assert.equal((await post(origin + "/api/launch-waitlist", {origin: preview})).status, 403);
  assert.equal((await post(origin + "/api/risonix/webhook")).status, 400);
  assert.equal((await post(origin + "/api/risonix/v1/admin/licenses")).status, 404);
  assert.equal((await get(origin + "/api/launch-waitlist")).status, 405);
  assert.equal(mock.mock.callCount(), 0);
});

test("Stripe events reach the original verification endpoint as the original bytes", async t => {
  const bytes = '{ "test": 0.0000 }\n';
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, services + "/api/risonix/webhook");
    assert.equal(opts.headers.get("stripe-signature"), "fixture");
    assert.equal(await new Response(opts.body).text(), bytes);
    return Response.json({ received: true });
  });
  const result = await post(origin + "/api/risonix/webhook", { "stripe-signature": "fixture" }, bytes);
  assert.equal(result.status, 200);
});

test("licence calls cannot follow redirects to a third party", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.redirect("https://example.org/"));
  const result = await post(origin + "/api/risonix/v1/licenses/heartbeat");
  assert.equal(result.status, 502);
  assert.equal(result.headers.has("location"), false);
});
