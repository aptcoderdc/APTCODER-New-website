import { describe, expect, it } from "vitest";
import { absoluteUrl, organizationJsonLd, pageHead, SITE_URL } from "./seo";
import { catalogueCourses } from "./data/courseCatalogue";
import { isCourseIndexed } from "./data/courseIndexing";
import { courseHead } from "@/routes/courses/$slug";
import { oldPages, sitePages } from "../../scripts/site-pages.mjs";

const metaContent = (head: ReturnType<typeof pageHead>, key: string) =>
  (head.meta as Record<string, string>[]).find((m) => m["name"] === key || m["property"] === key)?.[
    "content"
  ];

describe("page head tags", () => {
  it("uses the address GitHub Pages serves (folders end in /) as the canonical", () => {
    expect(absoluteUrl("/")).toBe(`${SITE_URL}/`);
    expect(absoluteUrl("/school")).toBe(`${SITE_URL}/school/`);
    expect(absoluteUrl("/courses?subject=Python")).toBe(`${SITE_URL}/courses/`);
    expect(absoluteUrl("/images/brand/og-image.jpg")).toBe(`${SITE_URL}/images/brand/og-image.jpg`);
  });

  it("gives every page a title, description, canonical, social tags and robots", () => {
    const head = pageHead({ path: "/school", title: "T", description: "D" });
    expect(head.links).toEqual([{ rel: "canonical", href: `${SITE_URL}/school/` }]);
    expect(metaContent(head, "og:url")).toBe(`${SITE_URL}/school/`);
    expect(metaContent(head, "og:image")).toMatch(/^https:\/\/.+\.jpg$/);
    expect(metaContent(head, "twitter:card")).toBe("summary_large_image");
    expect(metaContent(head, "robots")).toMatch(/^index, follow/);
    expect(
      metaContent(pageHead({ path: "/x", title: "T", description: "D", noindex: true }), "robots"),
    ).toBe("noindex, follow");
  });

  it("writes structured data that cannot close its script tag", () => {
    const head = pageHead({
      path: "/",
      title: "T",
      description: "D",
      jsonLd: [{ "@type": "Thing", name: "</script><b>" }],
    });
    const [script] = head.scripts;
    expect(script?.type).toBe("application/ld+json");
    expect(script?.children).not.toContain("</script>");
    expect(JSON.parse(script!.children).name).toBe("</script><b>");
  });
});

describe("organisation structured data", () => {
  it("names SNN EDUWORLD as the parent company, with its three brands", () => {
    const parent = organizationJsonLd()["parentOrganization"] as {
      name: string;
      subOrganization: { name: string; url: string }[];
    };
    expect(parent.name).toBe("SNN EDUWORLD Private Limited");
    expect(parent.subOrganization.map((brand) => brand.url)).toEqual([
      "https://aptcoder.com/",
      "https://kaushalhub.in/",
      "https://www.edubate.in/",
    ]);
  });
});

describe("course page head tags", () => {
  it("gives every course its own title and description", () => {
    const heads = catalogueCourses.map((course) => courseHead(course));
    const titles = heads.map((head) => metaContent(head, "og:title"));
    const descriptions = heads.map((head) => metaContent(head, "description"));
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("keeps titles and descriptions a useful length, and lets every course be indexed", () => {
    for (const course of catalogueCourses) {
      const head = courseHead(course);
      const title = metaContent(head, "og:title")!;
      // A long title leaves the brand out (Google shows the site name separately).
      if (title.length > 65) expect(title, course.id).not.toContain("APTCODER");
      const description = metaContent(head, "description")!;
      expect(description.length, course.id).toBeGreaterThanOrEqual(70);
      expect(description.length, course.id).toBeLessThanOrEqual(160);
      expect(metaContent(head, "robots"), course.id).toMatch(/^index, follow/);
    }
  });

  it("gives the page's own price in the structured data", () => {
    const course = catalogueCourses.find((c) => c.id === "CRS-001")!;
    const data = JSON.parse(courseHead(course).scripts[0]!.children);
    expect(data.offers).toMatchObject({ price: course.priceAmount, priceCurrency: "INR" });
  });

  it("includes Course and breadcrumb structured data", () => {
    const head = courseHead(catalogueCourses[0]!);
    const types = head.scripts.map((script) => JSON.parse(script.children)["@type"]);
    expect(types).toEqual(["Course", "BreadcrumbList"]);
  });
});

describe("site page list (pre-render and sitemap)", () => {
  it("lists every course page once and lists in the sitemap exactly the courses that may be indexed", () => {
    const pages = sitePages();
    const paths = pages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const course of catalogueCourses) {
      const page = pages.find((p) => p.path === `/courses/${course.routeSlug}`);
      expect(page, course.routeSlug).toBeDefined();
      expect(page!.indexable).toBe(isCourseIndexed(course));
    }
    expect(pages.filter((page) => page.indexable).map((page) => page.path)).toContain("/");
  });

  it("forwards the old website's addresses to pages that exist, never over a current page", () => {
    const paths = sitePages().map((page) => page.path);
    for (const [from, to] of oldPages()) {
      expect(paths, from).toContain(to);
      expect(paths, from).not.toContain(from);
    }
  });
});
