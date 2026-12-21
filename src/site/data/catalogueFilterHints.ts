import type { CatalogueFilterKey, CatalogueFilterValue, CatalogueFilters } from "./courseCatalogue";

/** Sidebar groups. Subjects are chosen in the subject bar above the results, not here. */
export type SheetFilterKey = Exclude<CatalogueFilterKey, "subjects">;

/** Option label as shown in the filters ("Assisted Learning (AL)" → "Assisted Learning"). */
export function filterOptionLabel(key: SheetFilterKey, value: CatalogueFilterValue): string {
  return key === "models" ? String(value).replace(/\s*\([^)]*\)/g, "") : String(value);
}

/** Shown when someone picks an option that no course matches under the current filters. */
export function emptyOptionMessage(key: SheetFilterKey, value: CatalogueFilterValue): string {
  const label = filterOptionLabel(key, value);
  if (key === "grades") return `No courses available in Grade ${label} for the selected filters.`;
  if (key === "languages") return `No courses available in ${label} for the selected filters.`;
  return `No ${label} courses available for the selected filters.`;
}

/** Sidebar/sheet filters in use (subjects are chosen in the subject bar, so they are not counted). */
export function countActiveSheetFilters(filters: CatalogueFilters): number {
  return (
    filters.models.length +
    filters.grades.length +
    filters.languages.length +
    filters.programTypes.length
  );
}
