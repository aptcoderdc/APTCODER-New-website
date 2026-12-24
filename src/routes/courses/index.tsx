import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import CoursesPage from "@/site/pages/CoursesPage";
import { absoluteUrl, pageHead } from "@/site/seo";
import { catalogueCourses, emptyCatalogueFilters } from "@/site/data/courseCatalogue";
import { useHydrated } from "@/site/useHydrated";
import {
  parseCatalogueSearch,
  serializeCatalogueSearch,
  validateCatalogueSearch,
} from "@/site/data/catalogueSearch";

/*
 * The static build prerenders /courses once, without a query string. Anything that depends on
 * the query (the filters, and noindex for filtered views) therefore waits until the browser has
 * hydrated that HTML; rendering it earlier makes React's hydration fail (error #418).
 */
export const Route = createFileRoute("/courses/")({
  validateSearch: validateCatalogueSearch,
  head: () =>
    pageHead({
      path: "/courses",
      title: "APTCODER | AI, Robotics & Coding Courses for Grades 1–12",
      description:
        "Browse APTCODER courses in coding, AI, robotics and app development. Filter by subject, grade, language and learning model, then book a free trial class.",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: catalogueCourses.map((course, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/courses/${course.routeSlug}`),
          })),
        },
      ],
    }),
  component: CoursesCatalogueRoute,
});

function CoursesCatalogueRoute() {
  const search = Route.useSearch();
  const routerNavigate = Route.useNavigate();
  // First render (server and hydration): no filters, matching the prerendered HTML. The URL's
  // filters apply right after; on client-side navigation they apply immediately.
  const hydrated = useHydrated();
  const filters = hydrated ? parseCatalogueSearch(search) : emptyCatalogueFilters;
  useFilteredViewNoindex(hydrated && hasSearchState(search));
  return (
    <CoursesPage
      filters={filters}
      onFiltersChange={(next, replace = false) => {
        void routerNavigate({ search: () => serializeCatalogueSearch(next), replace });
      }}
    />
  );
}

/**
 * Filtered or searched views are variations of /courses (their canonical URL is /courses), so
 * only the plain list is indexed: while one is shown, the page's robots tag says noindex.
 */
function useFilteredViewNoindex(noindex: boolean) {
  useEffect(() => {
    if (!noindex) return;
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) return;
    const previous = meta.content;
    meta.content = "noindex, follow";
    return () => {
      meta.content = previous;
    };
  }, [noindex]);
}

function hasSearchState(search: Record<string, unknown>) {
  return Object.keys(search).some((key) => key !== "sort" || search[key] !== "recommended");
}
