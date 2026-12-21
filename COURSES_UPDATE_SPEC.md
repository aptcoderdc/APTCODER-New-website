# COURSES_UPDATE_SPEC.md — Phase 5–7 Update Guide

## 1. New Course Workbook (`docs/Courses.xlsx`)
- **Primary Source:** `docs/Courses.xlsx` (strictly read-only).
- **Archive:** `docs/Course_Catalogue_Website.xlsx` remains in `docs/` for reference only—**break all code, script, and test connections to it**.
- **Schema Differences in `docs/Courses.xlsx`:**
  - Sheet names: `"Course Master"` (replaces `"Course Master (2)"`) and `"Lists"` (replaces `"Lists (2)"`).
  - Column name on `"Course Master"`: `"Level"` (replaces `"Live Level"`). `"Lists"` still uses `"Live Level"`.
  - Keep `scripts/sync-course-catalogue.py` reading `docs/Courses.xlsx` with `read_only=True` and update `scripts/test_sync_course_catalogue.py` to match.
- **Thumbnails & Descriptions:**
  - Generate/map 1280×720 thumbnails in `src/site/data/courseThumbnails.json` via `scripts/build-course-thumbnails.py`.
  - Populate `shortDescription` and `overview` for every active course in the synced catalogue.

## 2. Side Filters (`src/site/pages/CoursesPage.tsx`)
- Always render all master filter options (`gradeOptions`, `modelOptions`, `languageOptions`, `programTypeOptions`) so options **never disappear** when a subject or filter is selected.
- Style `0`-count options in solid grey, keep them clickable/tappable, and show a `sonner` toast (e.g., `"No courses available in Grade 6 for the selected filters."`) instead of silently disabling them.
- On mobile, add an active-filter count badge to the **Filters** button and apply the same tap-toast behavior to mobile `gradeChips`.

## 3. Course Cards (`src/site/components/CourseCard.tsx`)
- Remove `ageGroup` from the card detail grid.
- Place **Duration** (`Clock3`) and **Language** (`Languages`) in the primary detail row, keeping `levelLabel` and `lessons` aligned below.
- Update `src/site/components/CourseCard.test.tsx`.

## 4. Course Self-Registration (`src/site/pages/CourseDetailPage.tsx` & `src/site/data/contact.ts`)
- Add `SELF_REGISTRATION_OPEN = false` in `src/site/data/contact.ts` alongside `SIGN_IN_URL` (`https://aptcoder.edubate.in/`) and `SIGN_UP_URL` (`https://aptcoder.edubate.in/signup`).
- In the right-hand `<aside>` of `CourseDetailPage.tsx` (and accessible on mobile), add an inline **Course Registration** card (Student Name, Grade, Parent Email, Phone `+91`, pre-tagged with `course.id` and `course.title`) that submits to the existing `sheetForms.ts` handler.
- Include a **"Sign In on Student Portal →"** link (`SIGN_IN_URL`), plus a **"Register on Student Portal →"** CTA (`SIGN_UP_URL`) when `SELF_REGISTRATION_OPEN` is `true`.

## 5. School Page & Footer Address
- **`src/site/pages/SchoolPage.tsx`:** Replace the 4 emoji icons (`</>`, `🤖`, `🧠`, `📊`) under **More Than Just Coding Classes** with lightweight animated SVG icons.
- **`src/site/data/contact.ts`:** Update `OFFICE_ADDRESS_LINES[0]` from `"APTCODER C/O BHARAT IMPACT"` to `"APTCODER"`.
