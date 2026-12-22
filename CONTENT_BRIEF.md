# CONTENT_BRIEF.md — APTCODER Website v2

## 1. Brand & Contact Standards
- **Organization:** APTCODER (SNN Eduworld Private Limited)
- **Contact Details:** Maintained in `src/site/data/contact.ts`
- **Languages:** English (`en`) and Hindi (`hi`) via `LanguageContext`

## 2. Links & Portals (Fixes Required)
- **Production Auth (`src/site/data/contact.ts`):**
  - Update `SIGN_IN_URL` and `SIGN_UP_URL` to `https://aptcoder.edubate.in/`.
  - Update `CODELY_PORTAL_URL` to `https://codely.staging.platform.aptcoder.com/home.html`.
  - Update corresponding test assertions in `src/site/components/Navigation.test.tsx` and `src/site/pages/HomeRefresh.test.tsx`.
- **Dead External Domain (`aptcoder.com`):**
  - `src/site/data/groupBrands.ts` and `src/site/components/legal/LegalPage.tsx` link to `aptcoder.com`, which currently returns HTTP 521.
  - Self-referencing links point to `https://aptcoder.com/` (the live domain since December 2026; `newweb.aptcoder.com` is switched off).
- **Portal Clarity:** Clearly label **Student Login / Sign Up** (`aptcoder.edubate.in`) vs. **Codely Platform** (`codely.staging.platform.aptcoder.com/home.html`) in the navigation and footer.

## 3. SEO & Indexing Targets
- **Course Detail Indexing (`src/site/seo.ts`, `src/site/data/courseCatalogue.generated.json`, `src/site/data/vernaticsCourses.ts`):**
  - Currently all courses have `offeringApproved: false`, which forces `noindex, follow` and excludes them from `sitemap.xml`.
  - Once courses are approved for public search, enable `offeringApproved: true` so `scripts/write-seo-files.mjs` includes them in `sitemap.xml`.
- **Meta Descriptions (Target: 130–155 characters):**
  - Expand short descriptions on `/` (86 chars), `/courses/` (97), `/school/` (57), `/about/` (76), and `/contact/` (62).
  - Trim `/vernatics/` (176 chars) to 155 characters or fewer to prevent search snippet truncation.
- **Structured Data (`JSON-LD`):**
  - Add schema.org markup to `/vernatics/`, `/school/`, `/c-nat/`, `/about/`, `/contact/`, and `/careers/` using `pageHead({ jsonLd: [...] })`.

## 4. Accessibility & UX Copy
- **Partner Logo `alt` Text:** Add descriptive `alt` attributes to all 14 partner/organisation logos rendered on `/`.
- **Hero `<h1>` Spacing (`src/site/pages/HomePage.tsx`):** Add a space before `<br />` after `"From Curious Minds"` so screen readers and crawlers do not concatenate `"Mindsto"`.
- **Conversion CTAs:** Add clear duration/pricing indicators and a direct trial-booking CTA on `/courses/` cards and `/vernatics/`.
