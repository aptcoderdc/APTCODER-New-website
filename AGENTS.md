# Agent rules
- Site pages/components live in src/site and receive a `navigate(page)` prop; useSiteNavigate maps page keys to file routes (keeps imported components unchanged).

# Project notes (handover)
Background on how this site was built and what was decided along the way. These notes describe the
current state; they are not fixed rules, and the owner may change direction at any time. Ask when
something here conflicts with a new request.

## Where things live
- Live site: https://aptcoder.com/, served by GitHub Pages from this repo
  (aptcoderdc/APTCODER-New-website). Every push to `main` runs `.github/workflows/deploy-pages.yml`.
- The custom domain needs `public/CNAME` and the root-base handling in `vite.config.ts`
  (`PAGES_BASE_PATH` empty means base "/", so every asset and link is an absolute `/...` path;
  relative `./` paths broke the logo on pages opened directly). The 404.html app shell is
  rendered from `/?spa-shell` so it does not take the home page's place in the prerender.
  To test a Pages build locally: `node scripts/serve-pages-build.mjs` (serves `dist/client`
  like GitHub Pages).
- This repo started as a copy of KH11120/archive-unpack-and-play (built with Lovable). It is no
  longer connected to Lovable: the Lovable Vite preset, `.lovable/` and the editor hooks were
  removed, and `vite.config.ts` now lists the plugins itself (TanStack Start, React, Tailwind,
  tsconfig paths).
- So far the owner has pushed from GitHub Desktop, and agents have committed locally.

## SEO (technical)
- The site address is in `src/site/data/site.json` (now https://aptcoder.com). If the site
  moves domain, change it there: canonical tags, structured data, sitemap.xml and robots.txt follow.
- Every route builds its head with `pageHead()` in `src/site/seo.ts`: title, description,
  canonical (with the trailing slash GitHub Pages serves), Open Graph/Twitter tags with
  `public/images/brand/og-image.jpg`, robots, and JSON-LD (home: EducationalOrganization and
  WebSite; course pages: Course and BreadcrumbList).
- `npm run build:pages` also runs `scripts/write-seo-files.mjs`, which writes sitemap.xml and
  robots.txt into the build from the page list in `scripts/site-pages.mjs` (also used for the
  pre-render). Pages marked noindex stay out of the sitemap.
- Course pages are indexed (owner's decision, 24 Dec 2026). `src/site/data/courseIndexing.json`
  decides, for the robots tag and the sitemap together; list a route slug in `notIndexed` to keep
  one course out.
- `src/site/data/oldPages.json` forwards addresses of the previous website that search engines
  still list. Links and canonicals end in "/" (`trailingSlash: "always"`, `pageHref`).
- Header and menu items are real links (`PageLink`), so search engines can follow them.

## Course catalogue
- Source: `docs/Course_Catalogue_Website.xlsx`, sheet "Course Master (2)", with allowed values in
  "Lists (2)" (or "Lists" if there is no "Lists (2)"). Its "Live Level" column (called "Level" on
  older sheets; both are accepted) is checked against Lists' "Live Level" column.
  `scripts/sync-course-catalogue.py` opens it read-only, regenerates
  `src/site/data/courseCatalogue.generated.json`, checks every value against Lists and fails on
  anything unexpected; `scripts/test_sync_course_catalogue.py` tests it. The workbook is read-only
  input. `docs/Courses.xlsx` is an earlier workbook; nothing reads it any more.
- Pricing comes from the same sheet: lessons, plannedSessions (must equal lessons),
  ratePerSession, priceAmount/priceDisplay (sessions × rate must equal the price) and
  extraSessionsPolicy. Pricing is shown on course cards and in the registration card's price
  block (total and sessions, never the rate per session; `CoursePriceSummary` in `src/site/components/CoursePricing.tsx`) only; there is no
  "Pricing & Sessions" block. Cards show Language | Lessons, the price and two buttons on one
  line (no subject, Course/Camp/Capstone label, duration or level). Course pages show
  durations as "Up to …".
- Short descriptions (≤120 characters) and overviews (80–120 words) live in
  `src/site/data/courseDescriptions.json`, keyed by Record ID; the sync script merges them in.
- Filters:
  - The workbook's "Coding" subject is shown as "Programming" everywhere on the site
    (`SUBJECT_WEBSITE_NAMES` in `courseCatalogue.ts`); the workbook and generated file keep "Coding".
  - The horizontal subject bar on /courses is the Subject filter. It supports multi-select, and its
    order comes from `SUBJECT_BAR_ORDER` in `src/site/data/courseCatalogue.ts`. The URL form is
    `?subject=a,b`.
  - The sidebar filters are Learning Model, Grade, Language and Program Type.
  - Selections are OR'd within a group and AND'd across groups.
  - Difficulty/Level filters and the old category system were removed on purpose. Old
    `?category=` and `/courses/category/<slug>` links redirect to the matching subjects.
- Grades can span several values; `formatCourseGrades` shows labels like "Grade 10–12". Cards show
  duration and language in the first detail row, level and lessons below (no age group).
- The Vernatics courses (Robo Star/Orbit/Galaxy) are hand-added in
  `src/site/data/vernaticsCourses.ts`, not in the workbook.
- Thumbnails (see `docs/course-thumbnails.md`):
  - `scripts/build-course-thumbnails.py` draws `public/course-thumbnails/<id>.jpg` (1280x720) from
    the catalogue and `scripts/course-thumbnails/`. Run it after any catalogue change.
  - `src/site/data/courseThumbnails.json` is written by that script (the words on each image); a
    test fails when a thumbnail no longer matches its course.
  - Thumbnails carry logos along the top, so nothing may be laid over them on cards.
- After catalogue changes, earlier work checked every course and filter count against the Excel,
  and the subject bar on desktop, tablet and mobile (no horizontal page overflow).

## Website forms → Google Sheet
- All six forms post to one Google Apps Script web app: Free Class, Course Registration, KCC,
  Contact, School Sales Kit and Recorded Class. `src/site/api/sheetScript.test.ts` runs the script
  file against a pretend Sheet and fails if a form and its columns differ. While the live script
  has no `course_registration` (its URL lists the forms it knows), registrations are saved in the
  Contact tab instead. The URL is `SHEET_FORMS_URL` in `src/site/api/sheetForms.ts`, overridable
  with `VITE_SHEET_FORMS_URL`.
- The script source is `docs/google-sheets-forms/Code.gs`. A copy of it runs in Google under
  hello@aptcoder.com, which owns the Sheet (no separate data account). Changing the script means
  pasting the new code there and using Deploy → Manage deployments → Edit → New version, which
  keeps the URL. A first deployment from a new account gives a new URL, which must go into
  `SHEET_FORMS_URL`.
- A form shows success only when the script answers `{ ok: true }`, i.e. after the row is saved.
  Each form has a hidden honeypot field named "website".
- Emails are sent from hello@aptcoder.com. Everything below is editable in the Sheet's Settings tab.
  - The team gets a notification at "Team emails: <form>" (default hello@aptcoder.com), with
    reply-to set to the visitor.
  - Visitors get a confirmation at the address they typed when "Send customer confirmations" is
    Yes; replies go to "Reply-to address" (hello@aptcoder.com).
  - Every confirmation also goes as a hidden copy (BCC) to "Confirmation BCC" (default the sales
    person, shubham.s@aptcoder.in); empty = no BCC.
  - The Free Class form requires an email (website and script), so every request gets a
    confirmation.
- Known open risk, deliberately left for now: anyone can trigger confirmation emails to any
  address, and the confirmation includes text the visitor typed.
  - Ideas discussed: fixed-text confirmations, per-address and hourly limits, and Cloudflare
    Turnstile if junk rows appear.
  - The quick switch-off is Settings → "Send customer confirmations" = No.

## How work has gone so far
- Keep the existing design and change only what was asked; check the result in the browser
  preview (desktop and mobile) and with `npm test`. `GITHUB_PAGES=true PAGES_BASE_PATH="" npm run
  build:pages` reproduces the live build.
- Mobile: phones are below 640px (Tailwind `max-sm:` / `sm:`), tablets 640–1023px, desktop from
  1024px (`lg:`). Mobile-only changes use those variants so desktop stays unchanged. Before
  committing layout changes, run `scripts/layout-check.browser.js` (see scripts/README.md).
- Commit with clear messages and don't rewrite pushed history.
