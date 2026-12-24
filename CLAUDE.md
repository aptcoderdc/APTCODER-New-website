# CLAUDE.md — APTCODER Website v2 (`APTCODER_website_v2`)

## Project Overview
- **Brand:** APTCODER (an initiative of SNN Eduworld Pvt. Ltd.)
- **Live Target Domain:** `https://aptcoder.com/` (deployed to GitHub Pages via `.github/workflows/deploy-pages.yml`)
- **Tech Stack:** TanStack Start + TanStack Router + React 19 + TypeScript + Tailwind CSS v4 + Vite 8 + Vitest
- **Reference Docs:** Always read `AGENTS.md`, `CONTENT_BRIEF.md`, and `PROGRESS_LOG.md` before making changes.

## Mandatory Workflow Rules
1. **Incremental Progress Logging:** Update `PROGRESS_LOG.md` after every completed step (mark `[x]`, record modified files and test results) so work can resume cleanly if a session is interrupted.
2. **Design & Routing Preservation:**
   - All site pages and components live in `src/site/` and receive a `navigate(page)` prop mapped by `src/site/useSiteNavigate.ts`.
   - Keep `public/CNAME` and root-base asset handling (`/images/...`, `/videos/...`) intact; never switch to relative `./` asset paths.
   - Keep existing layout intact on desktop (`lg:`), tablet (`sm:`–`lg:`), and mobile (`max-sm:`).
3. **Course Catalogue Integrity:**
   - `docs/Course_Catalogue_Website.xlsx` is the active catalogue file and the source of truth for courses: sheet `"Course Master (2)"`, with dropdown values checked against `"Lists (2)"` (or `"Lists"`). `scripts/sync-course-catalogue.py` reads it read-only and generates `src/site/data/courseCatalogue.generated.json`, merging descriptions from `src/site/data/courseDescriptions.json`. Column J is `"Live Level"` (older sheets call it `"Level"`; both are read the same way).
   - Pricing columns are synced into `src/site/data/courseCatalogue.generated.json`: `"Number Of Lessons"` → `lessons`, `"Planned Sessions"` → `plannedSessions`, `"Rate / Session (₹)"` → `ratePerSession`, `"Course Price (MRP ₹)"` → `priceAmount` + `priceDisplay` (`"₹19,000"`), `"Extra Sessions Policy"` → `extraSessionsPolicy`.
   - Pricing is displayed on course cards (`priceDisplay`) and inside `CourseRegistrationCard` (`CoursePriceSummary`: total and sessions, never the rate per session) only. There is no separate "Pricing & Sessions" breakdown block on course pages.
   - Course cards show grade, learning model, title, description, Language | Lessons on one line, the price, and "Book Free Trial" + "View Course →" on one line. They do not show the subject label, `programType` (kept in the data for filtering), duration or level. Course pages show durations as "Up to …" (`formatCourseDuration`); the workbook values are not changed. `offeringApproved` is never set by the sync.
   - `docs/Courses.xlsx` is an earlier workbook and is no longer read. Never write to either workbook.
   - Do not break `scripts/test_sync_course_catalogue.py` or `src/site/seo.test.ts`.
4. **Verification Gate:** Before finishing any milestone, run:
   - `npm test` (Vitest unit & component tests)
   - `npm run lint`
   - `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run build:pages`
   - `node scripts/serve-pages-build.mjs` (to verify prerendered `dist/client` output, `sitemap.xml`, and `robots.txt`)

## Key Files
- `src/site/data/contact.ts` — Contact details, Codely portal URL, Sign In / Sign Up URLs
- `src/site/data/groupBrands.ts` & `src/site/components/legal/LegalPage.tsx` — Brand & legal links
- `src/site/data/site.json` & `src/site/seo.ts` — Canonical base URL, meta tags, Open Graph, JSON-LD
- `src/site/data/courseCatalogue.ts` & `src/site/data/vernaticsCourses.ts` — Course catalogue (search indexing: `src/site/data/courseIndexing.json`)
- `src/site/pages/HomePage.tsx` — Hero section, project builder, ecosystem cards, FAQs
- `src/site/components/spotlight/SpotlightSection.tsx` & `src/site/data/partners.ts` — Partner/organisation logos
- `scripts/write-seo-files.mjs` & `scripts/site-pages.mjs` — Prerendered routes, `sitemap.xml`, `robots.txt`
