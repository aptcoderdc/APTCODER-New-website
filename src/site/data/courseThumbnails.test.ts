import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import record from "./courseThumbnails.json";
import { catalogueCourses, type CourseRecord } from "./courseCatalogue";

const printed = record.thumbnails as Record<string, { title: string; labels: string[] }>;
const publicDir = path.resolve(__dirname, "../../../public");
const known = (value: string | undefined) => Boolean(value && value !== "Not specified");

/** What the thumbnail of this course should say, worked out here from the catalogue. */
function expectedText(course: CourseRecord) {
  const { gradeFrom, gradeTo, learningModel, language, levelLabel, title } = course;
  const labels: string[] = [];
  if (gradeFrom && gradeTo) {
    labels.push(gradeFrom === gradeTo ? `Grade ${gradeFrom}` : `Grades ${gradeFrom}–${gradeTo}`);
  }
  if (known(learningModel)) labels.push(learningModel.replace(/\s*\([^)]*\)/g, ""));
  if (levelLabel) labels.push(levelLabel);
  if (known(language) && language !== "English") labels.push(language);
  // "… Live" is shown as the "Live" label instead of in the name.
  return { title: learningModel === "Live" ? title.replace(/ Live$/, "") : title, labels };
}

// If one of these fails after a catalogue change, run scripts/build-course-thumbnails.py.
describe("course thumbnails", () => {
  it("has one thumbnail for every course and no leftovers", () => {
    const ids = catalogueCourses.map((course) => course.id).sort();
    expect(Object.keys(printed).sort()).toEqual(ids);
    expect(
      readdirSync(path.join(publicDir, "course-thumbnails"))
        .filter((name) => !name.startsWith("."))
        .sort(),
    ).toEqual(ids.map((id) => `${id.toLowerCase()}.jpg`));
  });

  it("prints the name, grades, learning model and language of its own course", () => {
    for (const course of catalogueCourses) {
      expect(printed[course.id], course.id).toEqual(expectedText(course));
    }
  });

  it("points every course at its own image file", () => {
    const urls = catalogueCourses.map((course) => course.thumbnailUrl!);
    expect(new Set(urls).size).toBe(catalogueCourses.length);
    for (const url of urls) expect(existsSync(path.join(publicDir, url)), url).toBe(true);
  });
});
