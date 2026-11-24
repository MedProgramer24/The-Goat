import { expect, test } from "@playwright/test";

/**
 * URL structure (spec amendment A-001): every page is under a locale prefix;
 * "/" redirects to "/en". These checks use the HTTP API directly, so they are
 * independent of JavaScript and run once (chromium project only).
 */
test.describe("locale routing", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "HTTP-only checks run once");
  });

  test("root redirects to /en", async ({ request }) => {
    const res = await request.get("/", { maxRedirects: 0 });
    expect([307, 308]).toContain(res.status());
    expect(new URL(res.headers()["location"], "http://x").pathname).toBe("/en");
  });

  test("/en is served directly (200, no redirect)", async ({ request }) => {
    const res = await request.get("/en", { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(res.headers()["location"]).toBeUndefined();
  });

  test("unprefixed paths redirect to the /en-prefixed path", async ({ request }) => {
    const res = await request.get("/some/page", { maxRedirects: 0 });
    expect([307, 308]).toContain(res.status());
    expect(new URL(res.headers()["location"], "http://x").pathname).toBe("/en/some/page");
  });

  for (const path of ["/", "/en", "/en/", "/some/page", "/fr", "/en/does-not-exist"]) {
    test(`no redirect loop for ${path} (chain ends within 3 hops)`, async ({ request }) => {
      let url = path;
      const seen = new Set<string>();
      let status = 0;
      for (let hop = 0; hop <= 3; hop++) {
        expect(seen.has(url), `loop at ${url}`).toBe(false);
        seen.add(url);
        const res = await request.get(url, { maxRedirects: 0 });
        status = res.status();
        const loc = res.headers()["location"];
        if (status < 300 || status >= 400 || !loc) break;
        url = new URL(loc, "http://x").pathname;
      }
      expect(status === 200 || status === 404, `ended with ${status} at ${url}`).toBe(true);
    });
  }

  test("unknown pages end in a 404 under the locale", async ({ request }) => {
    const res = await request.get("/en/does-not-exist");
    expect(res.status()).toBe(404);
  });

  test("no rewrite is used for the default locale", async ({ request }) => {
    const res = await request.get("/en", { maxRedirects: 0 });
    expect(res.headers()["x-middleware-rewrite"]).toBeUndefined();
  });

  test("hreflang is not duplicated in a Link response header", async ({ request }) => {
    const res = await request.get("/en", { maxRedirects: 0 });
    expect(res.headers()["link"] ?? "").not.toMatch(/hreflang/);
  });
});

test.describe("canonical, hreflang and sitemap", () => {
  test("home declares canonical /en, hreflang en and x-default /", async ({ page }) => {
    await page.goto("/en");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(canonical!).pathname).toBe("/en");

    const pairs = await Promise.all(
      (await page.locator('link[rel="alternate"][hreflang]').all()).map(
        async (l) => [await l.getAttribute("hreflang"), await l.getAttribute("href")] as const,
      ),
    );
    const map = Object.fromEntries(pairs.map(([h, u]) => [h, new URL(u!).pathname]));
    expect(map).toEqual({ en: "/en", "x-default": "/" });

    // Canonical and alternates share one origin.
    const origins = new Set(
      [canonical!, ...pairs.map(([, u]) => u!)].map((u) => new URL(u).origin),
    );
    expect(origins.size).toBe(1);
  });

  test("sitemap lists the public pages with matching alternates", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    // Chapters appear once their room is built: the five clubs, then Portugal.
    expect(locs).toEqual([
      "/en",
      "/en/about",
      "/en/clubs/sporting-cp",
      "/en/clubs/manchester-united",
      "/en/clubs/real-madrid",
      "/en/clubs/juventus",
      "/en/clubs/al-nassr",
      "/en/clubs/portugal",
      // The Hall of Trophies, past the tunnel's end (its own address).
      "/en/hall",
    ]);
    expect(locs.some((p) => p.includes("placeholder") || p.includes("style-lab"))).toBe(false);
    expect(xml).toMatch(/hreflang="en"[^>]*href="[^"]*\/en"/);
    expect(xml).toMatch(/hreflang="x-default"[^>]*href="[^"]*\/"/);
  });

  test("every internal link on the page carries the locale prefix", async ({ page }) => {
    await page.goto("/en");
    // One call for every link: the page lists a few hundred source links.
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    for (const href of hrefs) {
      if (!href || href.startsWith("#") || /^[a-z]+:/i.test(href)) continue; // fragment / absolute
      expect(href, `internal link without locale: ${href}`).toMatch(/^\/en(\/|$|#|\?)/);
    }
  });
});
