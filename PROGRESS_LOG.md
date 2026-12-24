# PROGRESS_LOG.md — APTCODER Website v2

Track every implementation step incrementally. Update status (`[ ]` -> `[x]`) and log modified files + test output after each phase.

## Phase 0: Workspace & Baseline
- [x] Clone `Github/APTCODER-New-website` into `APTCODER_website_v2`
- [x] Create `CLAUDE.md`, `CONTENT_BRIEF.md`, and `PROGRESS_LOG.md`
- [x] Run baseline `npm install` (or `bun install`) and `npm test` to verify clean starting state
  - 2026-12-11: `npm install` (bun not installed; created `package-lock.json`, node v24.14.1). `npm test`: 33 files / 231 tests passed.

## Phase 1: Critical Link & Portal Fixes
- [x] Update `SIGN_IN_URL` and `SIGN_UP_URL` in `src/site/data/contact.ts` to `https://aptcoder.edubate.in/` and `CODELY_PORTAL_URL` to `https://codely.staging.platform.aptcoder.com/home.html`
- [x] Update `src/site/components/Navigation.test.tsx` and `src/site/pages/HomeRefresh.test.tsx` to match the new URLs
- [x] Fix HTTP 521 links in `src/site/data/groupBrands.ts` and `src/site/components/legal/LegalPage.tsx` (and `src/site/seo.test.ts` if applicable)
- [x] Clarify portal labels in Navigation / Footer (`Student Login` vs. `Codely Platform`)
- Phase 1 log (2026-12-11):
  - Modified: `src/site/data/contact.ts`, `src/site/data/groupBrands.ts`, `src/site/components/legal/LegalPage.tsx`, `src/site/components/Navbar.tsx` ("Sign In" → "Student Login", desktop + mobile menu), `src/site/components/Footer.tsx` (new "Student Login / Sign Up" link beside "Codely Platform"), `src/site/i18n/hi.ts`, `src/site/components/Navigation.test.tsx`, `src/site/pages/HomeRefresh.test.tsx`, `src/site/seo.test.ts`.
  - Note: `SIGN_IN_URL` and `SIGN_UP_URL` are both `https://aptcoder.edubate.in/` as requested; legal text still reads "www.aptcoder.com" but now links to `https://newweb.aptcoder.com/`.
  - `npm test`: 33 files / 231 tests passed.

## Phase 2: SEO, Sitemap & Structured Data
- [ ] Enable `offeringApproved: true` for approved courses (and verify `scripts/write-seo-files.mjs` includes them in `sitemap.xml`)
  - DEFERRED (2026-12-11, owner's decision): the course catalogue will change in a future update, so no catalogue files were touched. All course pages stay `noindex` and out of `sitemap.xml` for now.
- [x] Update meta descriptions to 130–155 chars on `/`, `/courses/`, `/school/`, `/about/`, `/contact/`, and `/vernatics/`
- [x] Add `JSON-LD` structured data to `/vernatics/`, `/school/`, `/c-nat/`, `/about/`, `/contact/`, and `/careers/`
- Phase 2 log (2026-12-11):
  - Modified: `src/site/seo.ts` (new `webPageJsonLd()` and `serviceJsonLd()` helpers), `src/routes/index.tsx` (148 chars), `src/routes/courses/index.tsx` (153), `src/routes/school.tsx` (149), `src/routes/about.tsx` (148), `src/routes/contact.tsx` (151), `src/routes/vernatics.tsx` (151), `src/routes/c-nat.tsx`, `src/routes/careers.tsx`.
  - JSON-LD: WebPage/AboutPage/ContactPage + BreadcrumbList on all six; Service on /school, /vernatics, /c-nat; the organisation (with ContactPoint on /contact) as mainEntity on /about and /contact.
  - Added `src/site/mainPagesSeo.test.ts` (description lengths + JSON-LD types).
  - `npm test`: 34 files / 243 tests passed.

## Phase 3: Accessibility & UX Polish
- [x] Add descriptive `alt` text to all 14 partner/organisation logos on `/`
- [x] Fix hero `<h1>` trailing space before `<br />` in `src/site/pages/HomePage.tsx`
- [x] Add clear duration/pricing indicators & trial-booking CTA on `/courses/` cards and `/vernatics/`
- Phase 3 log (2026-12-11):
  - The 14 empty-alt images on `/` were the 12 logos in the scrolling strip's duplicate copy (`src/site/components/CredibilityStrip.tsx`) and the 2 video-testimonial posters (`src/site/components/testimonials/TestimonialsSection.tsx`). Both copies of each logo now carry the partner's full name (the copy stays `aria-hidden`); the posters use their existing `posterAlt`. The first copy already had alt text.
  - `src/site/pages/HomePage.tsx`: `{" "}` after "From Curious Minds" before the `<br />` (h1 now reads "From Curious Minds to Confident Creators.").
  - `src/site/components/CourseCard.tsx`: card is now an `<article>` whose title link stretches over the whole card (whole card still opens the course). Duration stays in its detail slot; above "View Course" a row shows "Free trial class available" (or `priceDisplay` once the catalogue has prices) and a "Book Free Trial" button that opens the site-wide Free Class popup. Checked in the browser at 375px, 1024px and 1280px (no horizontal overflow; button opens the popup without navigating).
  - `src/site/pages/VernaticsPage.tsx`: hero line "3 levels … · Free trial class available · Book a Free Trial →"; closing section adds a "Book a Free Trial Class" button. Vernatics courses have no duration in the data, so none is shown.
  - Prices: none shown yet (owner will supply them in a later update).
  - `src/site/i18n/hi.ts`: Hindi for the new strings.
  - Tests: `src/site/components/CourseCard.test.tsx`, `src/site/pages/VernaticsPage.test.tsx`, `src/site/data/partners.test.tsx` updated.
  - `npm test`: 34 files / 246 tests passed.

## Phase 4: Final Verification & Pages Build
- [x] Run `npm test` and `npm run lint` (0 errors)
  - `npm test`: 34 files / 246 tests passed. `npm run lint`: 0 errors, 10 warnings (pre-existing `react-refresh/only-export-components`).
  - To reach 0 errors: `eslint --fix` applied Prettier formatting to files with pre-existing formatting errors (AboutPage, ContactPage, HomePage, SchoolPage, RecordedClassLead, SchoolSalesKit, LanguageContext, useSiteNavigate, hi.ts, layout-check.browser.js, route files); the inline route components in `src/routes/{index,about,contact,school}.tsx` were named (`HomeRoute` etc.) to fix `react-hooks/rules-of-hooks`. `HomeRefresh.test.tsx` source regex loosened to accept the reformatted markup.
  - `scripts/test_sync_course_catalogue.py`: 8 tests OK (run in a scratch venv with `requirements-catalogue.txt`; `openpyxl` isn't installed in the system Python).
- [x] Run `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages` (succeeds)
- [x] Verify `dist/client/sitemap.xml`, `dist/client/robots.txt`, and local preview via `node scripts/serve-pages-build.mjs`
  - sitemap.xml: 10 main pages (course pages stay out until `offeringApproved` is set, deferred by the owner). robots.txt: `Allow: /` + sitemap link to https://newweb.aptcoder.com/sitemap.xml.
  - Prerendered heads: descriptions / (148), /courses/ (153), /school/ (149), /about/ (148), /contact/ (151), /vernatics/ (151); JSON-LD present on /vernatics/, /school/, /c-nat/, /about/, /contact/, /careers/.
  - `.claude/launch.json` "pages-build" now runs this repo's `scripts/serve-pages-build.mjs` (it pointed at an old checkout path).

## Open items
- Course indexing (`offeringApproved`) — waiting for the updated course catalogue.
- Prices on course cards / Vernatics — owner will supply; cards already show `priceDisplay` when set.
- Vernatics courses have no duration in `vernaticsCourses.ts`, so no duration is shown for them.

## Phase 5: Course Catalogue, Thumbnails & Descriptions
- [x] Break all connections to `docs/Course_Catalogue_Website.xlsx` (leave it in `docs/` as archive) and update `scripts/sync-course-catalogue.py` + `scripts/test_sync_course_catalogue.py` to read `docs/Courses.xlsx` (sheets `"Course Master"` and `"Lists"`, column `"Level"`) in read-only mode
  - 2026-12-14: `scripts/sync-course-catalogue.py` now reads `docs/Courses.xlsx` (`load_workbook(..., read_only=True, data_only=True)`), sheets "Course Master" / "Lists". Course Master's "Level" column is validated against Lists' "Live Level" column ("N/A" allowed). Whole-number float cells (e.g. Source Sno. `1.0`) are read as `"1"`.
  - Neither workbook was modified (SHA-1 before/after: Courses.xlsx `742a684c…`, Course_Catalogue_Website.xlsx `8e231426…`). No code, script or test reads the old workbook any more (only docs mention it as an archive).
  - Data change vs. the old workbook: same 113 courses (100 Course, 8 Camp, 5 Capstone) and the same IDs/titles/subjects/grades/durations; Courses.xlsx now fills in Learning Model (54 courses: "Not specified" → "Assisted Learning (AL)", which becomes a new Learning Model filter option), Language (86: "Not specified" → "English") and Difficulty for all 113.
  - Modified: `scripts/sync-course-catalogue.py`, `scripts/test_sync_course_catalogue.py` (12 → 14 tests incl. workbook/sheet names, Level ↔ Live Level, read-only), `src/site/data/courseCatalogue.generated.json` (regenerated), `src/site/data/courseCatalogue.test.ts` (CRS-001 now AL/English; 3 learning-model options), comments in `courseCatalogue.ts`, `vernaticsCourses.ts`, `homeCourseSubjects.ts`, `i18n/hi.ts`; docs `AGENTS.md`, `CLAUDE.md`, `scripts/README.md`, `docs/course-thumbnails.md`.
  - Note: `npm run catalogue:sync` calls the system `python3`, which has no openpyxl here; it was run with a scratch venv (`pip install -r requirements-catalogue.txt`).
- [x] Run `npm run catalogue:sync` and generate/map 1280x720 thumbnails (`src/site/data/courseThumbnails.json`, `scripts/build-course-thumbnails.py`) and descriptions (`shortDescription`, `overview`) for every course in `docs/Courses.xlsx`
  - Thumbnails: all 113 courses were already mapped. Checked each against the new Learning Model/Level data; CRS-055/067/079 (Live, All Levels, Grade 1) moved from the "Grade 1 Assisted Learning" images to `Demo-Grade-1 (ALTS)` (matches the other Live grades). `scripts/build-course-thumbnails.py` rebuilt `public/course-thumbnails/` — 113 files, all 1280×720.
  - Descriptions: new `src/site/data/courseDescriptions.json` (keyed by Record ID; ≤120-char `shortDescription`, 80–120-word `overview`, matching the site's own publication rules). The sync script merges it into the generated JSON and reports any course without one (0 missing). Each description is specific to the course series and includes the course's grades, ages, duration, learning model and (if not English) language; CRS-093 omits ages because the workbook flags its grades/ages as conflicting. Short descriptions are unique (they double as course-page meta descriptions). The 3 hand-added Vernatics courses (`vernaticsCourses.ts`) also got descriptions.
  - Descriptions were drafted for the site from course titles/subjects/levels — the owner should review the wording.
  - Tests: new Vitest check that every catalogue course has a valid shortDescription/overview; `scripts/test_sync_course_catalogue.py`: 14 OK; `npx vitest run src/site/seo.test.ts src/site/data`: 48 passed.

## Phase 6: Filter Behavior, Course Cards & Self-Registration
- [x] Update `FilterPanel` in `src/site/pages/CoursesPage.tsx` so unavailable options stay visible in solid grey (never hidden) and show a `sonner` toast (e.g., "No courses available in Grade 6 for the selected filters") when clicked/tapped
  - 2026-12-14: every group now lists the full master list (`gradeOptions`, `modelOptions`, `languageOptions`, `programTypeOptions`, built from all catalogue courses) instead of only the values in the chosen subjects, so options never disappear. 0-count options are no longer `disabled`: they render in solid grey (`text-gray-400`, grey checkbox; chips `bg-gray-100 text-gray-400`), stay clickable/tappable, leave the filters unchanged and show a toast from `emptyOptionMessage()` ("No courses available in Grade 6 for the selected filters." / "…in Hindi…" / "No Live courses available…"). A global `<Toaster position="top-center" closeButton />` was added to `src/routes/__root.tsx` (none was mounted before).
- [x] Update `src/site/components/CourseCard.tsx` to remove `ageGroup` and display `duration` and `language` prominently in the primary detail row (plus update `CourseCard.test.tsx`)
  - Detail grid is now Duration (`Clock3`) | Language (`Languages`) in the first row, Level | Lessons below, each in a fixed slot; age group removed from cards (still on the course page's "Course at a glance").
- [x] Add an inline Course Registration card (Student Name, Grade, Parent Email, Phone `+91`, tagged with `courseId` & `courseTitle` posting to `sheetForms.ts`) in the right-hand `<aside>` of `src/site/pages/CourseDetailPage.tsx`, plus a `SELF_REGISTRATION_OPEN` toggle in `src/site/data/contact.ts` linking to `https://aptcoder.edubate.in/signup` and `https://aptcoder.edubate.in/`
  - `contact.ts`: `SIGN_UP_URL` = `https://aptcoder.edubate.in/signup` (so the navbar "Join for Free" now opens /signup), `SIGN_IN_URL` unchanged, new `SELF_REGISTRATION_OPEN = false`.
  - New `src/site/components/CourseRegistrationCard.tsx`: Student Name, Grade (the course's own grades), Parent Email, Phone with a fixed `+91` prefix (10-digit Indian mobile check), honeypot, success/failure states + success toast; "Sign In on Student Portal →" (`SIGN_IN_URL`) always, "Register on Student Portal →" (`SIGN_UP_URL`) only when `SELF_REGISTRATION_OPEN` is true.
  - Submission: `sendToSheet()` from `sheetForms.ts`, unchanged. Because the deployed Code.gs only saves known forms/columns (and must not be changed), registrations go through the existing **contact** form via new `src/site/api/courseRegistration.ts`: Contact tab row with Full Name = student, Email = parent email, Phone = "+91 …", I am a = "Parent / Guardian", Regarding = "Course registration: <title> (<course ID>)", Message = all details incl. course ID and grade. The visitor gets the standard contact confirmation email. A dedicated "Course Registration" tab would need a Code.gs change + redeploy (owner's call).
  - `CourseDetailPage.tsx`: the `<aside>` now holds the existing summary box (still hidden below 1024px unless it has a price/action) plus the registration card (all sizes). The aside is no longer sticky (with the form it can be taller than the screen).
- [x] Enhance mobile UX: active-filter count badge on mobile Filters button, greyed-out mobile grade chips with tap toast, and mobile Self-Register CTA on `CourseDetailPage.tsx`
  - Filters button shows an orange count badge (`countActiveSheetFilters`: models + grades + languages + program types; subjects are in the subject bar) and is announced as "Filters, N active". Grade chips use the same grey + toast behaviour. The fixed phone bottom bar gets a "Register" button that jumps to `#register` (the card).
  - Hindi strings for the card, toasts and badge label added to `src/site/i18n/hi.ts`.
  - Modified: `src/site/pages/CoursesPage.tsx`, `src/site/pages/FilterPanel.test.tsx`, `src/site/components/CourseCard.tsx`, `src/site/components/CourseCard.test.tsx`, `src/site/pages/CourseDetailPage.tsx`, `src/site/data/contact.ts`, `src/site/components/Navigation.test.tsx` (Join for Free → /signup), `src/routes/__root.tsx`, `src/site/i18n/hi.ts`; new `src/site/components/CourseRegistrationCard.tsx`, `src/site/components/CourseRegistrationCard.test.tsx`, `src/site/api/courseRegistration.ts`. `src/site/api/sheetForms.ts` and `docs/google-sheets-forms/Code.gs` not modified.
  - Tests: FilterPanel 9 passed, CourseCard 13 passed, CourseRegistrationCard + Navigation 28 passed; `tsc --noEmit` clean.
  - Browser (dev server): /courses at 1280px — AI & ML selected keeps "Live 0" in grey, clicking it shows the toast and leaves 3 results; cards show Duration | Language then Level. At 375px — badge "2", all 12 grade chips (0-count grey), tapping Grade 11 shows the toast; course page bottom bar "Register" jumps to the card; no horizontal overflow on /courses or course pages. The form was not submitted from the browser (it would write a real row to the live Sheet); submission is covered by mocked tests.

## Phase 7: School Icons, Footer Address & Final Build
- [x] Replace the 4 emoji icons in `src/site/pages/SchoolPage.tsx` ("More Than Just Coding Classes": Coding, Robotics/Vernatics, AI & Emerging Tech, Assessments/C-NAT) with lightweight animated SVGs (or GIFs if provided)
  - 2026-12-14: new `src/site/components/SchoolFeatureIcon.tsx` — four inline SVGs in `currentColor`, so each keeps its card's accent (blue/orange/purple/green): code brackets that pulse apart with a blinking slash, a robot with a wiggling antenna and blinking eyes, neural-network nodes that light up in turn, and bar-chart bars that rise and fall. Animations are CSS keyframes in `src/styles.css` (`.school-icon-*`, transforms/opacity only) and switch off under `prefers-reduced-motion`. Test added to `SchoolPage.test.tsx`.
  - Browser: icons render in their accent colours and all 12 animated parts report running animations at 1280px.
- [x] Remove `"C/O BHARAT IMPACT"` from `OFFICE_ADDRESS_LINES` in `src/site/data/contact.ts` (set line 0 to `"APTCODER"`)
  - Footer/Contact page now read "APTCODER · C-26, C Block, Sector 59 · Noida, Uttar Pradesh 201309" (structured data already used lines 2–3 only). `SocialLinks.test.tsx` asserts the new first line.
- [x] Run `npm test`, `npm run lint`, and `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages`, and finalize `PROGRESS_LOG.md`
  - `npm test`: 35 files / 260 tests passed.
  - `npm run lint`: 0 errors, 10 warnings (the same pre-existing `react-refresh/only-export-components` warnings; the new filter helpers live in `src/site/data/catalogueFilterHints.ts` to avoid adding any).
  - `scripts/test_sync_course_catalogue.py`: 14 tests OK (scratch venv).
  - `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages`: succeeded; all routes prerendered; "Wrote sitemap.xml (10 pages) and robots.txt for https://newweb.aptcoder.com".
  - `node scripts/serve-pages-build.mjs` (launch config "pages-build"): `dist/client/robots.txt` = `Allow: /` + sitemap link; sitemap has 10 URLs (course pages stay noindex/out until `offeringApproved`); 113 thumbnails in `dist/client/course-thumbnails/`; `/courses/block-based-coding-applications/` prerenders its new meta description, overview and registration card (robots `noindex, follow`); `/` has no "BHARAT"; `/school/` has the four SVG icons. Course and school pages load from the build with no console errors.
  - Untouched (verified): `docs/Courses.xlsx` and `docs/Course_Catalogue_Website.xlsx` (same SHA-1 as before), `docs/google-sheets-forms/Code.gs` and `src/site/api/sheetForms.ts` (unchanged since 2026-12-11).

## Open items (after Phases 5–7)
- Course registrations are saved in the Sheet's **Contact** tab (Regarding = "Course registration: <title> (<ID>)"). A separate "Course Registration" tab and email wording need a Code.gs change and redeploy — owner's decision.
- Course descriptions (`src/site/data/courseDescriptions.json`, Vernatics in `vernaticsCourses.ts`) were drafted for the site; the owner should review the wording.
- `SELF_REGISTRATION_OPEN` is `false`; flip it in `src/site/data/contact.ts` when portal sign-up should be offered on course pages.
- CRS-093 (Hindi Codely, SL): the workbook flags its grades (1–12) and ages (9–13) as conflicting; ages are left out of its overview until confirmed.
- Course indexing (`offeringApproved`): still waiting on the owner (unchanged). Prices now come from the workbook (Phase 8).

## Phase 8: Course Master (2) Pricing, Cards & Pricing Section (2026-12-21)
- [x] Switch the catalogue source to `docs/Course_Catalogue_Website.xlsx` › "Course Master (2)" (dropdowns checked against "Lists (2)", falling back to "Lists")
  - `scripts/sync-course-catalogue.py`: `WORKBOOK` = Course_Catalogue_Website.xlsx, `SHEET` = "Course Master (2)", `LISTS_SHEETS` = ("Lists (2)", "Lists"); still `load_workbook(..., read_only=True, data_only=True)`, never saved. Column J "Live Level" is `COL_LEVEL`; a "Level" header is read as "Live Level" (`header_name`).
  - New columns: "Number Of Lessons" → `lessons`, "Planned Sessions" → `plannedSessions`, "Rate / Session (₹)" → `ratePerSession`, "Course Price (MRP ₹)" → `priceAmount` + `priceDisplay` ("₹19,000", Indian grouping), "Extra Sessions Policy" → `extraSessionsPolicy`. The build stops if lessons ≠ planned sessions or sessions × rate ≠ price. `programType` kept (filters/metadata); `offeringApproved` untouched (always false from the sync).
  - `CourseRecord` in `src/site/data/courseCatalogue.ts` gains `plannedSessions`, `priceAmount`, `ratePerSession`, `extraSessionsPolicy` (+ doc comments).
  - Sync run: "Course Master (2) records: 113 (dropdowns checked against Lists (2))" — Course 100 / Camp 8 / Capstone 5, all active; 113 written; 0 without lessons or price; 0 without a description. Same 113 Record IDs and the same titles/subjects/models/languages/durations as before. Rates: ₹950 × 108, ₹1,140 × 5 (Capstone). Prices: ₹4,750–₹57,000. Policy: "Included by APTCODER (₹0 extra to student)" on all 113.
  - Note: `docs/Course_Catalogue_Website.xlsx` has a new SHA-1 (e43ee3fa…) because the owner added "Course Master (2)"/"Lists (2)"; the script only reads it. `docs/Courses.xlsx` is unchanged (742a684c…) and no longer read.
  - Docs: `CLAUDE.md` (active catalogue file + column mapping), `AGENTS.md`, `scripts/README.md`, comments in `vernaticsCourses.ts`, `courseThumbnails.json` and `courseDescriptions.json` "about" text.
  - `scripts/test_sync_course_catalogue.py`: fixture uses "Live Level" + pricing columns; new PricingTests (mapping, Capstone rate, float/text numbers, rupee formatting, empty cells, inconsistent pricing stops the build) and source tests (Course Master (2), Lists (2)→Lists fallback, Level ≡ Live Level). 20 tests OK.
- [x] Course cards (`src/site/components/CourseCard.tsx`): removed the orange Course/Camp/Capstone label; every card now shows lessons ("20 lessons") and duration ("6 Months") with language and level (phone and desktop), and the price ("₹19,000") next to "Book Free Trial" (the existing price slot, now filled).
  - `CourseCard.test.tsx`: label test now asserts no type label; new test that Course/Camp/Capstone cards all show lessons and duration; fixture uses 20 lessons / 6 Months; price test uses ₹19,000.
- [x] Course pages: "Pricing & Sessions" section and price in the registration card
  - New `src/site/components/CoursePricing.tsx` (`CoursePricingSection`, `CoursePriceSummary`) and helpers in `src/site/data/coursePricing.ts` (`formatRupees`, `perSessionLabel`, `coursePriceLabel`, `EXTRA_SESSIONS_TEXT`, ...). The section (after "Course at a glance") shows total price, per-session rate ("₹950 / session", "₹1,140 / session" for Capstone), "20 lessons = 20 sessions" with "1 lesson = 1 session", Duration, Language, Difficulty / Level, Grades Covered, and a green callout: "Extra sessions at ₹0. Any extra sessions needed to finish the course are included by APTCODER at ₹0 extra to the student." Hidden for courses with no price/sessions (the hand-added Vernatics courses).
  - `CourseRegistrationCard.tsx`: price block at the top (₹ price, "20 sessions · ₹950 / session", "Extra sessions to finish: ₹0") plus a "Book a Free Trial Class" button (site free-class popup) above the registration form. The aside summary box no longer repeats the price.
  - Hindi strings/patterns added to `src/site/i18n/hi.ts`.
  - Tests: new `CoursePricing.test.tsx` (5), `CourseRegistrationCard.test.tsx` +2, `courseCatalogue.test.ts` CRS-001 pricing + "prices every workbook course" test.
- [x] Verify
  - `npm test`: 36 files / 271 tests passed. `npx tsc --noEmit`: clean.
  - `npm run lint`: 0 errors, 10 warnings (same pre-existing ones).
  - Python sync tests: 20 OK.
  - `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages`: succeeded; "Wrote sitemap.xml (10 pages) and robots.txt".
  - Served build (`pages-build`): robots.txt OK, sitemap 10 URLs; `/courses/coding-fundamentals-crs-001/` prerenders "Pricing & Sessions", ₹19,000 and ₹950 / session; Capstone page shows ₹22,800 and ₹1,140 / session; cards show no type label and show lessons + price at 1280px and 375px; no horizontal overflow at 375px. `/courses` and course pages load with no console errors. Opening a filtered URL directly (`/courses?subject=Python`) logged React hydration error #418 because the static page is prerendered unfiltered; fixed below.
- [x] Fix React hydration error #418 on directly opened filtered course links (2026-12-21)
  - Cause: GitHub Pages serves the one prerendered, unfiltered `/courses/` HTML for every query string. On load the browser rendered the URL's filters straight away (different course list and subject-chip links), and the route loader added a `noindex` robots tag the HTML did not have, so hydration failed and React re-rendered the whole page.
  - Fix: new `src/site/useHydrated.ts` (`useSyncExternalStore`: false on the server and during hydration, true afterwards and on client-side navigation). `src/routes/courses/index.tsx` renders with `emptyCatalogueFilters` until hydrated, then the URL's filters; the filtered-view `noindex` moved from the loader/head into an effect that sets the robots tag after hydration (and restores it when filters are cleared or the page is left). Canonical stays `/courses`. In production nothing changes for crawlers reading the HTML (the static HTML never had the noindex).
  - Test: new `src/site/useHydrated.test.tsx` (false when prerendering; `hydrateRoot` over prerendered HTML with no recoverable error, then true; true on a client render).
  - Verified on the served Pages build: `/courses?subject=Python&model=Live` (1 course), `/courses?subject=AI+%26+ML%2CData+Science%2CVernatics+%28Robotics%29` (11), `/courses?q=python&sort=az` (9, search box filled) load with no #418 from the current bundle; one robots tag, "noindex, follow" on filtered views and back to "index, follow" after "All Courses"; subject chip navigation still filters.
  - `npm test`: 37 files / 274 tests passed. `npm run lint`: 0 errors, 10 pre-existing warnings. `build:pages`: succeeded, sitemap 10 URLs, robots.txt unchanged.

## Phase 9: Final Card, Course Page & Stability Updates (2026-12-21)
- [x] Course cards (`src/site/components/CourseCard.tsx`)
  - Removed the grey uppercase subject label above the title; `programType` stays off the card.
  - Details row is now only Language | Lessons on one line (`flex-nowrap`, divider between); duration and difficulty/level removed from cards.
  - Price (`priceDisplay`, e.g. ₹19,000) kept, on its own line; "Free trial class available" when a course has no price.
  - "Book Free Trial" and "View Course →" are two equal buttons on one line (`grid-cols-2`, 44px tall). On phones the row spans the full card under the thumbnail; text size follows the space (container query: 14px from 240px, else 12px).
  - To keep both buttons readable next to the filter sidebar, `/courses` shows 2 cards per row from 640px up to 1279px and 3 from 1280px (was 3 from 1024px) — `src/site/pages/CoursesPage.tsx`.
  - Measured on the served build at 320, 375, 640, 768, 1024, 1180, 1280 and 1440px (/courses) and 768/1024/1280px (course page "Next step" cards): buttons on one line, labels fit, details on one line, no horizontal overflow.
  - `CourseCard.test.tsx` rewritten for the new card (no subject/type label; Language + Lessons only; price or trial cue; buttons side by side outside the course link). 14 tests.
- [x] Course pages (`src/site/pages/CourseDetailPage.tsx`)
  - Durations in the hero pill and "Course at a glance" show as "Up to 6 Months" / "Up to 3 Months" / "Up to 1 Week" via `formatCourseDuration()` in `src/site/data/coursePricing.ts` (leaves text already starting with "Up to"; workbook values unchanged).
  - Removed the "Pricing & Sessions" section (and `CoursePricingSection`, its ₹0 note and `hasCoursePricing`/`EXTRA_SESSIONS_TEXT`). `CoursePriceSummary` in the registration card is unchanged (price, "N sessions · ₹950 / session", "Extra sessions to finish: ₹0").
  - Hindi: patterns for "Up to N Months/Weeks"; removed strings of the deleted section.
  - Tests: `CoursePricing.test.tsx` (helpers, `formatCourseDuration`, price block) and new `src/site/pages/CourseDetailPage.test.tsx` (Up to durations, no Pricing & Sessions, price in the registration card).
- [x] "This page didn't load" on `/courses/intermediate-coding-concepts-crs-011`
  - Not reproducible on a fresh load of the current build (direct load, click-through from /courses, Hindi view, form use, moving between course pages) or on the dev server.
  - Reproduced the real cause: each build renames the code-split course-page file (`assets/_slug-<hash>.js`) and deletes the old one. A tab opened on an earlier build (several rebuilds happened during this session) clicking a course link requests the deleted file (404). TanStack Router reloads only once per error message per tab session; Safari's message ("Importing a module script failed.") never names the file, so after one such reload it shows the root error page "This page didn't load", and its "Try again" cannot recover (the router keeps the failed import).
  - Fix: new `src/site/chunkReload.ts` — `isChunkLoadError()` (Chrome/Firefox/Safari/Vite messages), `reloadForNewVersion()` (full reload, at most once per 10 s so a broken deploy cannot loop) and a `vite:preloadError` listener. `src/routes/__root.tsx`: the error page reloads automatically for such errors (shows "Loading the latest version…"), and "Try again" does a full reload for them. Tests: `src/site/chunkReload.test.ts` (7).
  - Verified on the served build: with the router's own reload already used and the course-page file removed, clicking CRS-011 triggered our reload; with the file back, "Try again" loaded the page. CRS-011, CRS-001, Block-Based Coding Applications, CRS-093, CRS-100, the Art & Music camp, the Block-Based Coding Capstone and Robo Star load with zero console errors from the current bundle; durations read "Up to …"; no Pricing & Sessions block.
- [x] Docs: `CLAUDE.md` Course Catalogue Integrity (source sheet, pricing fields synced, pricing shown on cards and `CourseRegistrationCard` only, card contents, "Up to" durations) and `AGENTS.md` updated.
- [x] Verification
  - `npm test`: 39 files / 283 tests passed. `npx tsc --noEmit`: clean.
  - `npm run lint`: 0 errors, 10 pre-existing warnings.
  - `scripts/test_sync_course_catalogue.py`: 20 OK.
  - `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages`: succeeded; "Wrote sitemap.xml (10 pages) and robots.txt". Served build checked as above.
  - Workbooks unchanged (`Course_Catalogue_Website.xlsx` e43ee3fa…, `Courses.xlsx` 742a684c…).

## Phase 10: Site address switched to aptcoder.com (2026-12-22)
- [x] The new site is live at https://aptcoder.com/ and `newweb.aptcoder.com` is switched off (404), but the pages still named newweb as their address. Replaced it everywhere.
  - Modified: `src/site/data/site.json` (canonical, Open Graph, JSON-LD, sitemap.xml, robots.txt follow it), `public/CNAME`, `src/site/data/groupBrands.ts` (footer link), `src/site/components/legal/LegalPage.tsx`, comments/tests (`assetUrl.ts`, `chunkReload.test.ts`, `Navigation.test.tsx`, `seo.test.ts`), `AGENTS.md`, `CLAUDE.md`, `README.md`, `CONTENT_BRIEF.md`.
  - `npm test`: 39 files / 283 tests passed. `npx tsc --noEmit`: clean. `npm run lint`: 27 Prettier errors in `src/site/i18n/hi.ts` (26) and `src/site/pages/HomePage.tsx` (1), all present before this change.
  - `build:pages`: succeeded; no "newweb" left in `dist/client`; canonical, og:url and og:image checked on all 126 pages; sitemap has 10 aptcoder.com URLs. Served build: pages 200, `/school` → `/school/`, unknown page 404.
- Open (outside the repo): redirect newweb.aptcoder.com to aptcoder.com in DNS/hosting; `https://www.aptcoder.com` has no valid certificate (GitHub Settings → Pages).

## Phase 11: New course thumbnails (2026-12-22)
- [x] Replaced all course thumbnails. The old ones were LMS artwork with other names on them ("Demo", "C-NAT … Practice Set", "Coding Book") and one image was shared by 27 courses. Each of the 116 courses (113 workbook + 3 Robo courses) now has its own: the three logos, course name, grades, learning model, "Hindi" where it applies, a student with an APTCODER laptop, and one visual for the subject. Design approved by the owner on a CRS-048 sample.
  - `scripts/build-course-thumbnails.py` rewritten: draws them from the catalogue with headless Chrome. Artwork and layout in new `scripts/course-thumbnails/` (students are AI-generated in Canva). Run it after every catalogue change; see `docs/course-thumbnails.md`.
  - `src/site/data/courseThumbnails.json` now records the words on each image; `courseThumbnails.test.ts` rewritten to compare them with the catalogue.
  - `src/site/data/vernaticsCourses.ts` (+ test): Robo courses use their own thumbnails instead of the plain robot photo.
  - `src/site/components/CourseCard.tsx`: the grade and learning model labels moved from over the image to above the title from 640px too, because they covered the logos.
  - Docs: `AGENTS.md`, `scripts/README.md`, `docs/course-thumbnails.md`.
- [x] Verification: `npm test` 39 files / 281 tests passed; `tsc --noEmit` clean; catalogue sync tests 20 passed; `npm run lint` 27 Prettier errors and 10 warnings, all present before; `build:pages` succeeded; all 116 images load from the served build; `/courses` at 1440px and 375px and a course page at 1280px checked, no sideways scrolling, no console errors. All 116 images looked at.

## Phase 12: Free trial popup knows the course (2026-12-22)
- [x] One popup for every "Book a Free Class / Free Trial" button. Opened from a course card or course page it names the course, offers only that course's classes (filled in when there is one), pre-selects its language and replaces "Interested In"; "Choose something else" brings back the general form.
  - The request is saved in the Sheet's existing "Interested In" column as "Course title (CRS-000)", so Code.gs and its deployment did not change.
  - `src/site/data/freeClass.ts`, new `src/site/data/freeClassCourse.ts`, `src/site/api/freeClass.ts`, `src/site/components/freeClass/FreeClassContext.tsx`, `FreeClassModal.tsx`, `src/site/i18n/hi.ts`.
- [x] Buttons that went to the Contact page (course pages x3, Courses page x2) or the Courses page (About) now open the popup: `CourseDetailPage.tsx`, `CoursesPage.tsx`, `AboutPage.tsx`, `src/routes/courses/index.tsx`; course buttons in `CourseCard.tsx` and `CourseRegistrationCard.tsx` pass their course; `Footer.tsx` and `VernaticsPage.tsx` stay general.
- [x] Verification: `npm test` 39 files / 288 tests passed (7 new in `FreeClass.test.tsx`); `tsc --noEmit` clean; `npm run lint` 27 errors and 10 warnings, same as before; `build:pages` succeeded; popup checked on the served build at 1280px and 375px and in Hindi, with the send intercepted in the browser (no test row was sent to the live Sheet).

## Phase 13: Course Registration in the Google Sheet (2026-12-22)
- [x] `docs/google-sheets-forms/Code.gs`: new form `course_registration` with its own tab, team email setting and confirmation (English and Hindi); the free class confirmation names the course when booked from one; the web app URL lists the forms it knows. Replaces the Contact-tab arrangement noted earlier in this log.
- [x] Website: `src/site/api/courseRegistration.ts` sends the new form and falls back to the Contact tab when the live script answers "invalid" (old version), so script and website can go live in any order. Also `src/site/api/sheetForms.ts`, `src/site/components/CourseRegistrationCard.tsx` (+ test), `AGENTS.md`.
- [x] New `src/site/api/sheetScript.test.ts` runs the real Code.gs against a pretend Sheet: every form, field and email.
- [x] Verification: `npm test` 40 files / 300 tests passed; `tsc --noEmit` clean; `npm run lint` 27 errors and 10 warnings, same as before; `build:pages` succeeded; form tried in the browser with the send intercepted (no row sent to the live Sheet).
- [ ] OWNER: paste Code.gs into the Sheet's script as hello@aptcoder.com, run "Set up tabs", then Deploy → Manage deployments → Edit → New version.

## Phase 14: Registration card shows the selected course (2026-12-23)
- [x] Course pages: the Course Registration card has a "Selected course" box (title, grades, learning model, language), and the price block no longer shows the price per session. `ratePerSession` stays in the data. Hindi text added.
  - `CourseRegistrationCard.tsx`, `CoursePricing.tsx` (+ tests), `src/site/data/coursePricing.ts`, `src/site/data/courseCatalogue.ts` (shared `displayLearningModel`), `CourseCard.tsx`, `CourseDetailPage.tsx`, `src/site/i18n/hi.ts`, `AGENTS.md`, `CLAUDE.md`; `courseThumbnails.test.ts` ignores hidden Mac files.
- [x] Verification: 40 test files / 301 tests (one failed on a Finder `.DS_Store` file; fixed and that file re-run); `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded and all 116 built course pages checked; card viewed at 1280px and 375px.

## Phase 15: One free trial button in the side column; Coding shown as Programming (2026-12-23)
- [x] `CourseRegistrationCard.tsx`: removed the "Book a Free Trial Class" button under the price; the hero, side box and phone bottom bar keep theirs.
- [x] The workbook's "Coding" subject is shown as "Programming" (`SUBJECT_WEBSITE_NAMES` in `src/site/data/courseCatalogue.ts`; `catalogueSearch.ts`, `i18n/hi.ts`). Workbook, generated file and course titles unchanged; `?subject=Coding` links and "coding" searches still work.
- [x] Verification: `npm test` 40 files / 302 tests passed; `tsc --noEmit` clean; catalogue sync tests 20 passed; lint totals as before; `build:pages` succeeded and all 116 built course pages checked; viewed at 1280px and 375px.

## Phase 16: Selected course box shows the name only (2026-12-23)
- [x] `CourseRegistrationCard.tsx` (+ test): removed the grade, learning model and language line from the "Selected course" box; the page already shows them.
- [x] Verification: `npm test` 40 files / 302 tests passed (all 116 courses checked); `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded; viewed at 1280px and 375px.

## Phase 17: Date and time in the free class popup; "Grade" everywhere (2026-12-23)
- [x] "Preferred Time" list replaced by a calendar and start times. On offer: from tomorrow (India time) up to 30 days ahead, no Sundays, 9:00 AM – 5:00 PM starts (Contact page hours: Mon – Sat, 9 AM – 6 PM). Both are required and checked again on sending. Rules, hours and extra closed days (holidays): `src/site/data/freeClassSchedule.ts`.
  - The Sheet's "Preferred Time" column gets e.g. "Sat, 26 December 2026, 10:00 AM (IST)"; no script change needed.
  - New `FreeClassDateField.tsx`, `FreeClassCalendar.tsx` (loaded only when opened); `FreeClassModal.tsx`, `src/site/data/freeClass.ts`, `src/site/api/freeClass.ts`, `i18n/hi.ts`.
- [x] School years are called "Grade" everywhere: `kcc.ts` (both popups' lists), `KccJoinModal.tsx`, `testimonials.ts`; Code.gs column labels too (existing Sheet tabs keep their "Class/Grade" heading).
- [x] Verification: `npm test` 40 files / 305 tests passed; `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded; popup tried at 1280px, at 375px in Hindi, and on the served build, with the send intercepted (no row sent to the live Sheet).

## Phase 18: Free class times 10:00 AM – 6:30 PM (2026-12-23)
- [x] Start times are now every half hour from 10:00 AM to 6:30 PM (owner's choice; replaces the hourly 9 AM – 5 PM list of Phase 17): `src/site/data/freeClassSchedule.ts`, `i18n/hi.ts`, tests. The Contact page still says 9:00 AM – 6:00 PM.
- [x] Verification: `npm test` 40 files / 306 tests passed; `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded; time list checked in the browser.

## Phase 19: Sheet script rechecked against the current forms (2026-12-23)
- [x] `docs/google-sheets-forms/Code.gs`: the parent's free class email repeats the date and time asked for; settings missing from the Settings tab use their standard value, so a new form's team email works without running "Set up tabs"; "Set up tabs" renames old "Class/Grade" headings to "Grade"; update steps rewritten (any editor saves the code, hello@aptcoder.com publishes the new version).
- [x] `src/site/api/sheetScript.test.ts`: 2 new tests (also: requests from the website version that is live now are still accepted).
- [x] Verification: `npm test` 40 files / 308 tests passed; `tsc --noEmit` clean; lint totals as before. Not run in Google; the live Sheet could not be opened from here.
- [x] OWNER: save Code.gs in the Sheet's script; hello@aptcoder.com publishes it (Manage deployments → Edit → New version). Replaces the open step in Phase 13.

## Phase 20: Every form detail in both emails (2026-12-23)
- [x] `docs/google-sheets-forms/Code.gs`: the visitor's confirmation (all six forms, English and Hindi) lists everything they filled in; replaces the date sentence of Phase 19. Left out for the visitor: our course ID, and any text containing a web link (stops misuse of the form for spam). The team's email lists every field, "Not given" when empty, and keeps line breaks in messages.
- [x] `src/site/api/sheetScript.test.ts`: both emails checked field by field for each form.
- [x] Verification: `npm test` (run in two halves) 40 files / 315 tests passed; `tsc --noEmit` clean; lint totals as before; sample emails viewed. No website code changed, so no new build. Not run in Google; the live script is still the old version, so the OWNER step in Phase 19 is still open (use this newer file).
- [x] Published by the owner on 2026-12-23 at the same URL: the live script now lists all six forms, including `course_registration`. Still to confirm with a real test: that the emails show the details list (the URL cannot show this) and come from hello@aptcoder.com.
- [x] Live test on https://aptcoder.com (2026-12-23, asked for by the owner): all six forms filled in and sent as TEST entries (chirag.k@aptcoder.in, 9999999999); the live script answered `ok` (row saved) and each form showed its success screen. Email arrival and content still to be confirmed from the inboxes; TEST rows to be deleted from the Sheet.
- [x] Owner confirmed on 2026-12-23 that the test emails arrived with the full details.

## Phase 21: Google result: description and site name (2026-12-23)
- [x] Home description now leads with AI and robotics, then programming, without "Live" (owner's request), 153 characters: `src/routes/index.tsx`; same order in `src/site/data/site.json` (organisation data) and `public/site.webmanifest`.
- [x] Google shows the site name as "aptcoder". The site already gives "APTCODER" in the WebSite data, og:site_name and title; the inner pages' WebSite data now names it too (`src/site/seo.ts`). The lowercase domain is deliberately not added as an `alternateName`: Google could show that instead.
- [x] Verification: `npm test` (two halves) 40 files / 315 tests passed; `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded and the built pages checked.
- [ ] OWNER: after pushing, request indexing of https://aptcoder.com/ in Search Console (URL Inspection). Google decides the site name; it can take days to weeks.

## Phase 22: Technical SEO audit and fixes (2026-12-24)
- [x] Audited all built pages and the live site (status codes, redirects, titles, descriptions, canonicals, robots, sitemap, structured data, headings, images, internal links).
- [x] Course pages opened to search engines at the owner's request: all 116 indexed and in `sitemap.xml` (10 → 126 pages). `src/site/data/courseIndexing.json` decides; `offeringApproved` is unchanged.
- [x] Previous website's addresses still listed by search engines (about, contact, privacy, terms, four course pages) returned 404; now forwarded: `src/site/data/oldPages.json`, `scripts/write-seo-files.mjs`.
- [x] Internal links go straight to the final address with "/" (were ~1,800 links through a redirect): `src/router.tsx`, `src/site/page.ts`, `useSiteNavigate.ts`.
- [x] `/courses/` holds a link to every course (70 could not be reached by a crawler; the cards behind "Load more" are now in the page, hidden until used) and an ItemList. Course data gained price and level; long titles drop the brand, two very short descriptions are extended.
- [x] 404 page: own title, noindex, no home-page canonical. About timeline headings h4 → h3. News picture sizes. Sitemap without a false "last modified". 12 MB source TIFF no longer published.
- [x] Verification: 40 files / 318 tests passed (two tests timed out once under heavy load, passed on rerun); catalogue tests 20 passed; `tsc --noEmit` clean; lint totals as before; `build:pages` succeeded; built site tried in the browser at 1280px and 375px.
- Known, not changed: React hydration message (#418) on the 404 page only, already on the live site; the page shows correctly.
- [ ] OWNER: www certificate; remove the unused `newweb` DNS record; submit the sitemap in Search Console after pushing.

## Phase 23: Page titles that say what we offer (2026-12-24)
- [x] APTCODER stays first (owner's request): home "AI, Robotics & Programming Classes for Kids", courses "AI, Robotics & Coding Courses for Grades 1–12", schools "AI, Robotics & Coding Programs for Schools", Vernatics "Vernatics Robotics Classes for Kids", C-NAT "C-NAT Coding Olympiad for School Students" (all under 60 characters), with Hindi versions in `i18n/hi.ts`. About, Contact, Careers and legal pages unchanged.
- [x] Verification: 40 files / 318 tests passed; `tsc --noEmit` clean; lint totals as before (27 + 10); `build:pages` succeeded and the built titles checked. After that only line breaks changed in `hi.ts` (translation tests rerun).

## Phase 24: "Meet Our Team" removed (2026-12-24)
- [x] Removed at the owner's request: the About section, the footer link "Our Team", `src/site/data/team.ts`, its test and Hindi texts. The closing About section is now white, so it stands apart from "Our Journey" above it. The portraits in `public/images/team` and `scripts/build-team-photos.py` were then deleted too, with the owner's OK.
- [x] Google's lowercase "aptcoder" rechecked on the live site: title, og:site_name, WebSite and organisation data and manifest all say "APTCODER". Nothing to change in the code; see the owner step in Phase 21. `https://www.aptcoder.com` still fails on its certificate.
- [x] Verification: 39 files / 315 tests passed; `tsc --noEmit` clean; lint totals as before (27 + 10); `build:pages` succeeded; About checked on the built site at desktop width and 375px.
