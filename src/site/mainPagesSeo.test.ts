import { describe, expect, it } from "vitest";
import { Route as home } from "@/routes/index";
import { Route as courses } from "@/routes/courses/index";
import { Route as school } from "@/routes/school";
import { Route as about } from "@/routes/about";
import { Route as contact } from "@/routes/contact";
import { Route as vernatics } from "@/routes/vernatics";
import { Route as cnat } from "@/routes/c-nat";
import { Route as careers } from "@/routes/careers";

type Head = {
  meta: Record<string, string>[];
  scripts: { type: string; children: string }[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const headOf = (route: { options: { head?: any } }): Head =>
  route.options.head({ loaderData: { noindex: false } }) as Head;

const description = (head: Head) => head.meta.find((m) => m["name"] === "description")?.["content"];
const jsonLdTypes = (head: Head) =>
  head.scripts.map((script) => (JSON.parse(script.children) as { "@type": string })["@type"]);

describe("main page meta descriptions", () => {
  it.each([
    ["/", home],
    ["/courses/", courses],
    ["/school/", school],
    ["/about/", about],
    ["/contact/", contact],
    ["/vernatics/", vernatics],
  ])("%s has a 130–155 character description", (_path, route) => {
    const text = description(headOf(route))!;
    expect(text.length).toBeGreaterThanOrEqual(130);
    expect(text.length).toBeLessThanOrEqual(155);
  });
});

describe("main page structured data", () => {
  it.each([
    ["/vernatics/", vernatics, ["WebPage", "BreadcrumbList", "Service"]],
    ["/school/", school, ["WebPage", "BreadcrumbList", "Service"]],
    ["/c-nat/", cnat, ["WebPage", "BreadcrumbList", "Service"]],
    ["/about/", about, ["AboutPage", "BreadcrumbList"]],
    ["/contact/", contact, ["ContactPage", "BreadcrumbList"]],
    ["/careers/", careers, ["WebPage", "BreadcrumbList"]],
  ])("%s has JSON-LD", (_path, route, types) => {
    expect(jsonLdTypes(headOf(route))).toEqual(types);
  });
});
