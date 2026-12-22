# Course thumbnails

All 116 course thumbnails (113 from the workbook, plus Robo Star, Robo Orbit and Robo Galaxy) are
drawn by `scripts/build-course-thumbnails.py`, so the words on them always come from the course data.

## What is on a thumbnail

Only these, by the owner's request (no slogans, extra icons or other companies' logos):

1. The APTCODER, STEM.org Accredited and Codely logos, top left.
2. The course name. For Live courses, "Live" is a label instead of part of the name.
3. Labels: grades, learning model, and "Hindi" for Hindi courses (names stay in English).
4. A student of a suitable age (Grades 1–3, 4–6, 7–9, 10–12) with an APTCODER laptop.
5. One visual for the subject. Colours are per subject; the general Coding courses are green
   (Fundamentals), purple (Intermediate) and red (Advanced).

## Rebuilding

Run this after the catalogue changes (names, grades, learning model, language, new courses):

    python3 -m pip install -r requirements-catalogue.txt
    python3 scripts/build-course-thumbnails.py

It needs Google Chrome and internet access (Google Fonts) and takes about 20 seconds.

- A new course name needs a line in `LAYOUTS` in the script (how the name is split over lines). The
  script stops if the lines do not read exactly as the course name.
- A new subject needs an entry in `SUBJECT_COLOR` and a visual (`SUBJECT_ART`, drawn in
  `scripts/course-thumbnails/template.html`).
- `src/site/data/courseThumbnails.json` is written by the script and records the words on each
  image. `courseThumbnails.test.ts` compares it with the catalogue and fails if one is out of date.

## Artwork

- `scripts/course-thumbnails/students/`: 15 cut-out students, AI-generated in Canva (not real
  people). `scripts/course-thumbnails/logos/`: the STEM.org and Codely logos from the owner.
- Vernatics and Robo courses show the real robot photo (`public/videos/vernatics-poster.jpg`).
- `public/Thumbnail Samples` holds the earlier LMS artwork. The site no longer uses it, and the
  deploy leaves it out.
