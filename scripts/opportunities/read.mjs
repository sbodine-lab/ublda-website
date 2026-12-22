// Reads a web page as a visitor would. Tries a plain request first and opens a
// real browser only when a site needs scripts or refuses the request. Chrome comes
// with GitHub's machines, so nothing is downloaded there.
import { htmlText, plain } from "./facts.mjs";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function request(url) {
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": UA, accept: "text/html,*/*" }, signal: AbortSignal.timeout(20_000) });
    if (!(res.headers.get("content-type") ?? "").includes("html")) return { status: res.status, text: "", links: [], final: res.url };
    const html = await res.text();
    const links = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].flatMap((m) => {
      try { return [new URL(m[1].replaceAll("&amp;", "&"), res.url).href]; } catch { return []; }
    });
    return { status: res.status, text: htmlText(html), links, final: res.url };
  } catch (error) {
    return { status: error.name === "TimeoutError" ? "timeout" : "unreachable", text: "", links: [] };
  }
}

/** reader({ browser }) returns read(url, wants) and close(). Each page is read once. */
export function reader({ browser: useBrowser = true } = {}) {
  let launching;
  const pages = new Map();
  async function open(url) {
    try {
      launching ??= import("playwright").then(({ chromium }) => chromium.launch({ channel: "chrome" }).catch(() => chromium.launch()));
      const context = await (await launching).newContext({ userAgent: UA, viewport: { width: 1280, height: 900 } });
      try {
        const page = await context.newPage();
        const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
        await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
        const seen = await page.evaluate(() => ({
          text: `${document.body.innerText} ${document.body.textContent}`,
          links: [...document.querySelectorAll("a[href]")].map((a) => a.href),
        }));
        return { status: res?.status() ?? "unreachable", text: plain(seen.text), links: seen.links, final: page.url() };
      } finally {
        await context.close();
      }
    } catch {
      return { status: "unreachable", text: "", links: [] };
    }
  }
  async function once(url) {
    let page = await request(url);
    if (typeof page.status === "string") page = (await new Promise((r) => setTimeout(r, 1500)), await request(url));
    if (!useBrowser || page.status === 404 || page.status === 410) return page;
    // Short pages are usually an empty shell that fills in with scripts.
    if (page.status === 200 && page.text.length > 600) return page;
    const live = await open(url);
    return live.status === 200 ? live : page;
  }
  return {
    async read(url, wants = []) {
      if (!pages.has(url)) pages.set(url, once(url));
      const page = await pages.get(url);
      if (!useBrowser || page.status !== 200 || page.browser || wants.every((q) => page.text.includes(plain(q)))) return page;
      // The words may be added by a script, so look once more in the browser.
      const live = await open(url);
      const both = live.status === 200 ? { ...page, text: `${page.text} ${live.text}`, links: [...page.links, ...live.links], browser: true } : { ...page, browser: true };
      pages.set(url, Promise.resolve(both));
      return both;
    },
    async close() {
      if (launching) await (await launching.catch(() => null))?.close();
    },
  };
}
