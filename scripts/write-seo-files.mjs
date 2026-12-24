// Writes sitemap.xml, robots.txt, the redirects for the old website's addresses and the 404 page's
// head tags into the GitHub Pages build (dist/client), after
// `vite build`. Run by `npm run build:pages`. The address comes from src/site/data/site.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { oldPages, sitePages, siteUrl } from "./site-pages.mjs";

const out = (name) => join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "client", name);
const base = siteUrl();

// No <lastmod>: the build does not know when a page last really changed, and search engines ignore
// a date that changes on every publish.
// Pages are listed at the address GitHub Pages serves them from (folders end in "/").
const loc = (path) => (path === "/" ? `${base}/` : `${base}${path}/`);

const urls = sitePages()
  .filter((page) => page.indexable)
  .map(
    (page) =>
      `  <url>\n    <loc>${loc(page.path)}</loc>\n` +
      `    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority.toFixed(1)}</priority>\n  </url>`,
  );

writeFileSync(
  out("sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);

writeFileSync(
  out("robots.txt"),
  `# Every page may be crawled; pages that should not be indexed say so in their own robots tag.\nUser-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`,
);

// GitHub Pages cannot send a 301, so each old address gets a small page that forwards at once;
// Google treats that as a permanent redirect.
for (const [from, to] of oldPages()) {
  mkdirSync(out(from), { recursive: true });
  writeFileSync(
    out(`${from}/index.html`),
    `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>APTCODER</title>\n` +
      `<meta http-equiv="refresh" content="0; url=${loc(to)}">\n<link rel="canonical" href="${loc(to)}">\n` +
      `</head>\n<body><p>This page has moved: <a href="${loc(to)}">${loc(to)}</a></p></body>\n</html>\n`,
  );
}

// 404.html is rendered from the home page's address, so it carries the home page's tags. It must
// not look like a second home page: own title, noindex, no canonical or structured data.
const notFound = readFileSync(out("404.html"), "utf8")
  .replace(/<title>[^<]*<\/title>/, "<title>APTCODER | Page Not Found</title>")
  .replace(/(<meta name="robots" content=")[^"]*"/, '$1noindex, follow"')
  .replace(/<link rel="canonical"[^>]*>/, "")
  .replace(/<script type="application\/ld\+json">.*?<\/script>/gs, "");
writeFileSync(out("404.html"), notFound);

console.log(
  `Wrote sitemap.xml (${urls.length} pages), robots.txt and ${oldPages().length} redirects for ${base}`,
);
