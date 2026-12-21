#!/usr/bin/env python3
"""Build the website course catalogue from docs/Course_Catalogue_Website.xlsx.

Source: the "Course Master (2)" sheet (one row per course), checked against the dropdown
values on the "Lists (2)" sheet (or "Lists" if a workbook has no "Lists (2)"). The workbook
is opened read-only and never written to. (docs/Courses.xlsx is an earlier workbook; nothing
reads it any more.)

Rules (all from the workbook):
  - Only rows whose Type is Course, Camp or Capstone and whose LMS Status is Active are used.
    Every such row becomes exactly one website course, so the website count always equals the
    workbook count. Record IDs must be unique.
  - Title: the "Display Name (cleaned from "New Lesson Name")" column; the LMS name only if a
    row has no display name (listed in the report). Nothing is reworded.
  - Subject, Type (= Program Type), Learning Model and Language are copied as written and must be
    values listed on Lists. "Not specified" is kept as data; the site never shows it as a
    filter option or badge (see src/site/data/courseCatalogue.ts).
  - Grades: the "Grades Covered" column ("5" or "10, 11, 12") is the full list of grades a course
    covers. The Grade column ("Grade 5" or "Multi-Grade") must agree with it.
  - Age Group and Course Duration are copied as written.
  - The Subject is the catalogue's subject bar; there are no separate website categories.
  - Difficulty and Level are kept for reference only; the site has no Level filter. The column
    is "Live Level" on Course Master (2) and "Level" on older sheets; both are read the same
    way, and its allowed values are the "Live Level" column on Lists.
  - Pricing: "Number Of Lessons" -> lessons, "Planned Sessions" -> plannedSessions,
    "Rate / Session (₹)" -> ratePerSession, "Course Price (MRP ₹)" -> priceAmount and
    priceDisplay ("₹19,000"), "Extra Sessions Policy" -> extraSessionsPolicy. The build stops
    if lessons and planned sessions differ, or if sessions x rate is not the price.
  - Display order = row order on the sheet.
  - Short descriptions and overviews are not in the workbook: they are written in
    src/site/data/courseDescriptions.json (keyed by Record ID) and merged in here. A course
    without one is listed in the report.
  - Other fields the workbook does not contain (outcomes, syllabus...) are left empty; the
    site hides them.
  - Thumbnails are handled separately (src/site/data/courseThumbnails.json).

    python3 -m pip install -r requirements-catalogue.txt
    python3 scripts/sync-course-catalogue.py
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = ROOT / "docs" / "Course_Catalogue_Website.xlsx"
SHEET = "Course Master (2)"
# Dropdown values: "Lists (2)" goes with "Course Master (2)"; "Lists" is the fallback.
LISTS_SHEETS = ("Lists (2)", "Lists")
OUTPUT = ROOT / "src" / "site" / "data" / "courseCatalogue.generated.json"
DESCRIPTIONS = ROOT / "src" / "site" / "data" / "courseDescriptions.json"

INCLUDED_TYPES = ("Course", "Camp", "Capstone")
ACTIVE = "Active"

COL_ID = "Record ID"
COL_SNO = "Source Sno."
COL_LMS_NAME = "LMS Course Name (original)"
COL_DISPLAY = 'Display Name (cleaned from "New Lesson Name")'
COL_TYPE = "Type"
COL_SUBJECT = "Subject"
COL_MODEL = "Learning Model"
COL_DIFFICULTY = "Difficulty"
COL_GRADE = "Grade"
COL_LEVEL = "Live Level"
# Older sheets call the same column "Level"; it is read as "Live Level".
COLUMN_ALIASES = {"Level": COL_LEVEL}
LISTS_COL_LEVEL = "Live Level"
COL_LANGUAGE = "Language"
COL_STATUS = "LMS Status"
COL_GRADES_COVERED = "Grades Covered"
COL_AGE = "Age Group"
COL_DURATION = "Course Duration"
COL_FLAGS = "Data Flags"
COL_LESSONS = "Number Of Lessons"
COL_SESSIONS = "Planned Sessions"
COL_RATE = "Rate / Session (₹)"
COL_PRICE = "Course Price (MRP ₹)"
COL_EXTRA = "Extra Sessions Policy"
REQUIRED_COLUMNS = (
    COL_ID, COL_SNO, COL_LMS_NAME, COL_DISPLAY, COL_TYPE, COL_SUBJECT, COL_MODEL,
    COL_DIFFICULTY, COL_GRADE, COL_LEVEL, COL_LANGUAGE, COL_STATUS, COL_GRADES_COVERED,
    COL_AGE, COL_DURATION, COL_LESSONS, COL_SESSIONS, COL_RATE, COL_PRICE, COL_EXTRA,
)

# Course Master column -> Lists column whose values that column's cells must use.
LIST_COLUMNS = {
    COL_TYPE: COL_TYPE,
    COL_SUBJECT: COL_SUBJECT,
    COL_MODEL: COL_MODEL,
    COL_LANGUAGE: COL_LANGUAGE,
    COL_GRADE: COL_GRADE,
    COL_LEVEL: LISTS_COL_LEVEL,
}
# Values the Level column may hold that are not dropdown entries on Lists.
LEVEL_EXTRA = {"N/A"}

UNRESOLVED = {"", "not specified"}
UNRESOLVED_MODELS = UNRESOLVED | {"alts (meaning to confirm)", "recorded", "n/a (assessment)"}


def clean(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, float) and value.is_integer():
        value = int(value)  # e.g. Source Sno. stored as 1.0
    text = re.sub(r"\s+", " ", str(value)).strip()
    return text or None


def header_name(value: Any) -> str | None:
    """Column header as the script knows it ("Level" is read as "Live Level")."""
    name = clean(value)
    return COLUMN_ALIASES.get(name, name) if name else None


def whole_number(record_id: str, column: str, value: Any) -> int | None:
    """A count or rupee amount cell: empty, or a whole number (19000, 19000.0, "19,000")."""
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    if isinstance(value, bool):
        raise ValueError(f"{record_id}: {column} {value!r} is not a number")
    if isinstance(value, (int, float)):
        number = float(value)
    else:
        text = re.sub(r"[₹,\s]", "", str(value))
        if not re.fullmatch(r"\d+(\.0+)?", text):
            raise ValueError(f"{record_id}: {column} {value!r} is not a number")
        number = float(text)
    if not number.is_integer() or number < 0:
        raise ValueError(f"{record_id}: {column} {value!r} is not a whole number")
    return int(number)


def format_rupees(amount: int | None) -> str | None:
    """19000 -> "₹19,000" (Indian digit grouping: 150000 -> "₹1,50,000")."""
    if amount is None:
        return None
    digits = str(amount)
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while len(head) > 2:
        groups.insert(0, head[-2:])
        head = head[:-2]
    if head:
        groups.insert(0, head)
    return "₹" + ",".join(groups + [tail])


def pricing(record_id: str, row: dict[str, Any]) -> dict[str, Any]:
    lessons = whole_number(record_id, COL_LESSONS, row.get(COL_LESSONS))
    sessions = whole_number(record_id, COL_SESSIONS, row.get(COL_SESSIONS))
    rate = whole_number(record_id, COL_RATE, row.get(COL_RATE))
    price = whole_number(record_id, COL_PRICE, row.get(COL_PRICE))
    if lessons is not None and sessions is not None and lessons != sessions:
        raise ValueError(
            f"{record_id}: {COL_LESSONS} ({lessons}) differs from {COL_SESSIONS} ({sessions})"
        )
    if None not in (sessions, rate, price) and sessions * rate != price:
        raise ValueError(f"{record_id}: {sessions} sessions x ₹{rate} is not {COL_PRICE} ₹{price}")
    return {
        "lessons": lessons,
        "plannedSessions": sessions,
        "ratePerSession": rate,
        "priceAmount": price,
        "priceDisplay": format_rupees(price),
        "extraSessionsPolicy": clean(row.get(COL_EXTRA)),
    }


def slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")


def parse_grades(record_id: str, grade: str | None, covered: Any) -> list[int]:
    """All grades a course covers, from Grades Covered, checked against the Grade column."""
    text = clean(covered)
    grades: list[int] = []
    if text:
        for part in re.split(r"[,;]", text):
            part = part.strip()
            if not part:
                continue
            if not re.fullmatch(r"\d{1,2}", part) or not 1 <= int(part) <= 12:
                raise ValueError(f"{record_id}: unreadable Grades Covered {text!r}")
            if int(part) not in grades:
                grades.append(int(part))
    single = re.fullmatch(r"Grade (\d{1,2})", grade or "")
    if not grades and single:
        grades = [int(single.group(1))]
    grades.sort()
    if single and grades != [int(single.group(1))]:
        raise ValueError(f"{record_id}: Grade {grade!r} disagrees with Grades Covered {text!r}")
    if grade == "Multi-Grade" and len(grades) < 2:
        raise ValueError(f"{record_id}: Multi-Grade but Grades Covered is {text!r}")
    return grades


def assign_route_slugs(courses: list[dict[str, Any]]) -> None:
    """Every course gets a distinct, stable URL. Titles that are not ASCII (e.g. Hindi) or are
    shared by several records get the record ID added; titles themselves never change."""
    title_counts = Counter(course["slug"] for course in courses)
    used: set[str] = set()
    for course in courses:
        base = course["slug"]
        record = course["id"].lower()
        candidate = base if base and title_counts[base] == 1 else f"{base}-{record}".strip("-")
        if candidate in used:
            raise ValueError(f"Route slug collision: {candidate}")
        course["routeSlug"] = candidate
        used.add(candidate)


def row_to_course(row: dict[str, Any]) -> dict[str, Any]:
    record_id = clean(row[COL_ID])
    display = clean(row[COL_DISPLAY])
    lms_name = clean(row[COL_LMS_NAME])
    title = display or lms_name
    if not record_id or not title:
        raise ValueError(f"Row {row.get(COL_SNO)!r} has no Record ID or name")
    subject = clean(row[COL_SUBJECT])
    if not subject or subject.casefold() in UNRESOLVED:
        raise ValueError(f"{record_id}: has no Subject")
    grades = parse_grades(record_id, clean(row[COL_GRADE]), row[COL_GRADES_COVERED])
    live_level = clean(row[COL_LEVEL])
    prices = pricing(record_id, row)

    return {
        "id": record_id,
        "title": title,
        "slug": slugify(title),
        "routeSlug": "",
        "catalogueInclusion": "intended",
        # The workbook has no publish/approval field; approval is never inferred.
        "offeringApproved": False,
        "subject": subject,
        "programType": clean(row[COL_TYPE]),
        "learningModel": clean(row[COL_MODEL]) or "Not specified",
        # Difficulty / Level: reference only (no Level filter on the site).
        "level": clean(row[COL_DIFFICULTY]) or "Not specified",
        "liveLevel": None if live_level in (None, "N/A") else live_level,
        "language": clean(row[COL_LANGUAGE]) or "Not specified",
        "lessons": prices["lessons"],
        "plannedSessions": prices["plannedSessions"],
        "grades": grades,
        "gradeFrom": grades[0] if grades else None,
        "gradeTo": grades[-1] if grades else None,
        "ageGroup": clean(row[COL_AGE]),
        "duration": clean(row[COL_DURATION]),
        "shortDescription": None,
        "overview": None,
        "learningOutcomes": [],
        "thumbnailReady": False,
        "thumbnailUrl": None,
        "displayOrder": None,
        "projects": [],
        "prerequisites": None,
        "certificate": None,
        "enrolCta": None,
        "priceDisplay": prices["priceDisplay"],
        "priceAmount": prices["priceAmount"],
        "ratePerSession": prices["ratePerSession"],
        "extraSessionsPolicy": prices["extraSessionsPolicy"],
        "faqs": [],
        "relatedCourseIds": [],
        "seoTitle": None,
        "seoDescription": None,
        "syllabus": [],
        # Source traceability (not shown on the site).
        "source": {
            "sourceSno": clean(row[COL_SNO]),
            "lmsName": lms_name,
            "titleFrom": "Display Name" if display else "LMS Course Name",
            "revisionLessons": None,
        },
    }


def ordered_values(courses, field, unresolved=UNRESOLVED, order=()) -> list[str]:
    values: list[str] = []
    for course in courses:
        value = course.get(field)
        if value and value.casefold() not in unresolved and value not in values:
            values.append(value)
    rank = {value.casefold(): index for index, value in enumerate(order)}
    return sorted(values, key=lambda v: (rank.get(v.casefold(), len(rank)), values.index(v)))


def load_descriptions(path: Path = DESCRIPTIONS) -> dict[str, dict[str, str]]:
    if not path.is_file():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))["descriptions"]


def apply_descriptions(
    courses: list[dict[str, Any]], descriptions: dict[str, dict[str, str]]
) -> list[str]:
    """Copies each course's shortDescription and overview in; returns IDs that have none."""
    missing: list[str] = []
    for course in courses:
        entry = descriptions.get(course["id"])
        if not entry:
            missing.append(course["id"])
            continue
        course["shortDescription"] = clean(entry.get("shortDescription"))
        course["overview"] = clean(entry.get("overview"))
    return missing


def lists_sheet_name(sheetnames) -> str:
    """The first of LISTS_SHEETS the workbook has."""
    for name in LISTS_SHEETS:
        if name in sheetnames:
            return name
    raise ValueError(f"Workbook has none of the sheets {', '.join(LISTS_SHEETS)}")


def read_lists(workbook) -> dict[str, list[str]]:
    """Dropdown values per column on the Lists sheet, in sheet order."""
    rows = workbook[lists_sheet_name(workbook.sheetnames)].iter_rows(values_only=True)
    headers = [clean(value) for value in next(rows)]
    lists: dict[str, list[str]] = {header: [] for header in headers if header}
    for values in rows:
        for header, value in zip(headers, values):
            if header and clean(value):
                lists[header].append(clean(value))
    return lists


def main() -> int:
    if not WORKBOOK.is_file():
        print(f"Workbook not found: {WORKBOOK}", file=sys.stderr)
        return 2
    workbook = load_workbook(WORKBOOK, data_only=True, read_only=True)
    if SHEET not in workbook.sheetnames:
        raise ValueError(f"Workbook is missing the {SHEET} sheet")
    lists_sheet = lists_sheet_name(workbook.sheetnames)
    lists = read_lists(workbook)
    rows = workbook[SHEET].iter_rows(values_only=True)
    headers = [header_name(value) for value in next(rows)]
    missing = [column for column in REQUIRED_COLUMNS if column not in headers]
    if missing:
        raise ValueError(f"{SHEET} is missing columns: {', '.join(missing)}")

    records = [dict(zip(headers, values)) for values in rows if any(v is not None for v in values)]
    for record in records:
        for column, list_column in LIST_COLUMNS.items():
            value = clean(record[column])
            if column == COL_LEVEL and value in LEVEL_EXTRA:
                continue
            if value and value not in lists.get(list_column, []):
                raise ValueError(
                    f"{record[COL_ID]}: {column} {value!r} is not on {lists_sheet} › {list_column}"
                )
    selected = [
        r for r in records
        if clean(r[COL_TYPE]) in INCLUDED_TYPES and clean(r[COL_STATUS]) == ACTIVE
    ]
    courses = [row_to_course(record) for record in selected]
    for order, course in enumerate(courses, start=1):
        course["displayOrder"] = order
    if len({course["id"] for course in courses}) != len(courses):
        raise ValueError("Duplicate Record IDs among selected courses")
    assign_route_slugs(courses)
    missing_descriptions = apply_descriptions(courses, load_descriptions())

    options = {
        "subjects": ordered_values(courses, "subject", order=lists[COL_SUBJECT]),
        "learningModels": ordered_values(
            courses, "learningModel", UNRESOLVED_MODELS, lists[COL_MODEL]
        ),
        "languages": ordered_values(courses, "language", order=lists[COL_LANGUAGE]),
        "programTypes": ordered_values(courses, "programType", order=INCLUDED_TYPES),
        "grades": sorted({grade for c in courses for grade in c["grades"]}),
    }

    OUTPUT.write_text(
        json.dumps({"source": f"docs/{WORKBOOK.name} > {SHEET}", "options": options,
                    "courses": courses}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    # ---- Report -------------------------------------------------------------------------
    by_type = Counter((clean(r[COL_TYPE]), clean(r[COL_STATUS])) for r in records)
    print(f"{SHEET} records: {len(records)} (dropdowns checked against {lists_sheet})")
    for kind in INCLUDED_TYPES:
        inactive = sum(n for (t, s), n in by_type.items() if t == kind and s != ACTIVE)
        print(f"  {kind}: {by_type[(kind, ACTIVE)]} active, {inactive} not active")
    print(f"Courses written to the website catalogue: {len(courses)}")
    for key in ("subject", "learningModel", "language", "duration", "lessons", "priceDisplay",
                "ratePerSession", "extraSessionsPolicy"):
        print(f"By {key}: {dict(Counter(c[key] for c in courses))}")
    print(f"Options: {json.dumps(options, ensure_ascii=False)}")
    for c in courses:
        if c["source"]["titleFrom"] != "Display Name":
            print(f"  NO DISPLAY NAME - using LMS name for now: {c['id']} {c['title']!r}")
        if not c["grades"]:
            print(f"  NO GRADES: {c['id']} {c['title']!r}")
    no_price = [c["id"] for c in courses if c["priceAmount"] is None or c["lessons"] is None]
    print(f"Courses without lessons or a price: {len(no_price)}")
    for course_id in no_price:
        print(f"  NO PRICE / LESSONS: {course_id}")
    print(f"Courses without a description in {DESCRIPTIONS.name}: {len(missing_descriptions)}")
    for course_id in missing_descriptions:
        print(f"  NO DESCRIPTION: {course_id}")
    flagged = [r for r in selected if clean(r.get(COL_FLAGS))]
    print(f"Rows with Data Flags (shown as written; please confirm in the sheet): {len(flagged)}")
    for r in flagged:
        print(f"  {r[COL_ID]}: {clean(r[COL_FLAGS])}")
    print(f"Generated: {OUTPUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
