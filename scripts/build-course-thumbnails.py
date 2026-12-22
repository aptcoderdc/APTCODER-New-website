#!/usr/bin/env python3
"""Draw every course thumbnail (1280 x 720) from the course data.

Each thumbnail shows only: the APTCODER, STEM.org and Codely logos, the course name, its
grades / learning model / language, a student with an APTCODER laptop, and one visual that fits
the course. The words come from src/site/data/courseCatalogue.generated.json (and the three Robo
courses in vernaticsCourses.ts), so run this again after the catalogue changes:

    python3 -m pip install -r requirements-catalogue.txt
    python3 scripts/build-course-thumbnails.py            # all courses
    python3 scripts/build-course-thumbnails.py CRS-048    # only some

It needs Google Chrome (or set CHROME=/path/to/chrome) and internet access for the fonts.
Artwork and layout: scripts/course-thumbnails/. Output: public/course-thumbnails/<id>.jpg and
src/site/data/courseThumbnails.json, which records the words printed on each image; a test
compares them with the catalogue, so an out-of-date thumbnail is noticed.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART_DIR = ROOT / "scripts" / "course-thumbnails"
CATALOGUE = ROOT / "src" / "site" / "data" / "courseCatalogue.generated.json"
RECORD = ROOT / "src" / "site" / "data" / "courseThumbnails.json"
OUTPUT_DIR = ROOT / "public" / "course-thumbnails"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
WIDTH, HEIGHT = 1280, 720
PER_PAGE = 10

# Not in the workbook: see src/site/data/vernaticsCourses.ts.
ROBO_COURSES = [
    {"id": f"VERN-00{i}", "title": title, "subject": "Vernatics (Robotics)", "grades": [],
     "learningModel": "Not specified", "language": "Not specified", "levelLabel": level}
    for i, (title, level) in enumerate(
        [("Robo Star", "Simple Level"), ("Robo Orbit", "Moderate Level"), ("Robo Galaxy", "Tough Level")], 1)
]

# How each name is split over the lines: (small line above, big lines, coloured band, line below).
# The lines must read exactly as the course name; build() stops if they do not.
LAYOUTS = {
    "Coding Fundamentals": ("", ["CODING"], "FUNDAMENTALS", ""),
    "Intermediate Coding Concepts": ("INTERMEDIATE", ["CODING"], "CONCEPTS", ""),
    "Advanced Coding Concepts": ("ADVANCED", ["CODING"], "CONCEPTS", ""),
    "Block-Based Coding Fundamentals": ("", ["BLOCK-BASED", "CODING"], "FUNDAMENTALS", ""),
    "Intermediate Block-Based Coding": ("INTERMEDIATE", ["BLOCK-BASED", "CODING"], "", ""),
    "Advanced Block-Based Coding": ("ADVANCED", ["BLOCK-BASED", "CODING"], "", ""),
    "Block-Based Coding Applications": ("", ["BLOCK-BASED", "CODING"], "APPLICATIONS", ""),
    "Block-Based Coding Capstone": ("", ["BLOCK-BASED", "CODING"], "CAPSTONE", ""),
    "Block-Based Coding Camp": ("", ["BLOCK-BASED", "CODING"], "CAMP", ""),
    "Web Development Fundamentals": ("", ["WEB", "DEVELOPMENT"], "FUNDAMENTALS", ""),
    "Intermediate Web Development": ("INTERMEDIATE", ["WEB", "DEVELOPMENT"], "", ""),
    "Advanced Web Development": ("ADVANCED", ["WEB", "DEVELOPMENT"], "", ""),
    "Web Development Applications": ("", ["WEB", "DEVELOPMENT"], "APPLICATIONS", ""),
    "Web Development Capstone": ("", ["WEB", "DEVELOPMENT"], "CAPSTONE", ""),
    "Web Development Camp": ("", ["WEB", "DEVELOPMENT"], "CAMP", ""),
    "Python Fundamentals with Block Coding": ("", ["PYTHON"], "FUNDAMENTALS", "with Block Coding"),
    "Intermediate Python with Block Coding": ("INTERMEDIATE", ["PYTHON"], "WITH BLOCK CODING", ""),
    "Advanced Python with Block Coding": ("ADVANCED", ["PYTHON"], "WITH BLOCK CODING", ""),
    "Python Programming Applications with Block Coding":
        ("", ["PYTHON"], "PROGRAMMING APPLICATIONS", "with Block Coding"),
    "Python Programming Concepts": ("", ["PYTHON"], "PROGRAMMING CONCEPTS", ""),
    "Python Transition Program": ("", ["PYTHON"], "TRANSITION PROGRAM", ""),
    "Python Programming Capstone": ("", ["PYTHON"], "PROGRAMMING CAPSTONE", ""),
    "Python Programming Camp": ("", ["PYTHON"], "PROGRAMMING CAMP", ""),
    "Programming Fundamentals with Codely": ("", ["PROGRAMMING"], "FUNDAMENTALS", "with Codely"),
    "Game Development using p5.js": ("", ["GAME", "DEVELOPMENT"], "USING p5.js", ""),
    "Game Development Fundamentals with Codely": ("", ["GAME", "DEVELOPMENT"], "FUNDAMENTALS", "with Codely"),
    "Creative Coding with p5.js": ("", ["CREATIVE", "CODING"], "WITH p5.js", ""),
    "Introduction to Cryptography": ("INTRODUCTION TO", ["CRYPTOGRAPHY"], "", ""),
    "Cryptography Concepts Camp": ("", ["CRYPTOGRAPHY"], "CONCEPTS CAMP", ""),
    "Creative Art with Coding": ("", ["CREATIVE", "ART"], "WITH CODING", ""),
    "Music Creation with Coding": ("", ["MUSIC", "CREATION"], "WITH CODING", ""),
    "Art and Music with Coding Camp": ("", ["ART AND", "MUSIC"], "WITH CODING CAMP", ""),
    "Introduction to Blockchain": ("INTRODUCTION TO", ["BLOCKCHAIN"], "", ""),
    "Blockchain Concepts Camp": ("", ["BLOCKCHAIN"], "CONCEPTS CAMP", ""),
    "Foundations of Data Science": ("FOUNDATIONS OF", ["DATA", "SCIENCE"], "", ""),
    "Data Science Camp": ("", ["DATA", "SCIENCE"], "CAMP", ""),
    "JavaScript Fundamentals": ("", ["JAVASCRIPT"], "FUNDAMENTALS", ""),
    "Foundations of Artificial Intelligence & Machine Learning":
        ("FOUNDATIONS OF", ["ARTIFICIAL", "INTELLIGENCE"], "& MACHINE LEARNING", ""),
    "Artificial Intelligence & Machine Learning Camp":
        ("", ["ARTIFICIAL", "INTELLIGENCE"], "& MACHINE LEARNING CAMP", ""),
    "Vernatics Fundamentals": ("", ["VERNATICS"], "FUNDAMENTALS", ""),
    "Advanced Vernatics Concepts": ("ADVANCED", ["VERNATICS"], "CONCEPTS", ""),
    "Cloud Computing Capstone": ("", ["CLOUD", "COMPUTING"], "CAPSTONE", ""),
    "Application Development Capstone": ("", ["APPLICATION", "DEVELOPMENT"], "CAPSTONE", ""),
    "Robo Star": ("", ["ROBO", "STAR"], "", ""),
    "Robo Orbit": ("", ["ROBO", "ORBIT"], "", ""),
    "Robo Galaxy": ("", ["ROBO", "GALAXY"], "", ""),
}

# Background (edge, glow behind the student), accent, and shadow under the big letters.
YELLOW = "#ffc928"
COLORS = {
    "green": ("#053d2a", "#0c8a58", YELLOW, "#04291d"),
    "purple": ("#2c0f66", "#7a35d9", YELLOW, "#1d0947"),
    "crimson": ("#5a0a24", "#c4234f", YELLOW, "#3d0617"),
    "navy": ("#04114a", "#0d3fc4", YELLOW, "#0a2a8f"),
    "orange": ("#9a3606", "#f27a1c", "#ffe08a", "#6b2403"),
    "teal": ("#05404a", "#0f8fa0", YELLOW, "#032b32"),
    "magenta": ("#560d49", "#b23a9c", "#7fe3f5", "#3a0831"),
    "violet": ("#1f1257", "#5140c9", "#ffb13d", "#140b3a"),
    "rose": ("#6b0d3c", "#de3d80", "#ffe08a", "#480727"),
    "slate": ("#0c2230", "#2b6a86", "#7dead0", "#07161f"),
    "charcoal": ("#17181f", "#4a4d5e", "#f7df1e", "#0b0c10"),
    "forest": ("#04343a", "#0a7d74", "#9cf28c", "#022327"),
    "steel": ("#14263f", "#3a6799", "#ff9d4d", "#0c182a"),
    "sky": ("#063a78", "#1a86de", YELLOW, "#042a58"),
    "indigo": ("#1d1b6e", "#4f55e6", "#8ff0c4", "#13114a"),
}
SUBJECT_COLOR = {
    "Block Coding": "orange", "Web Development": "teal", "Python": "navy",
    "Programming Fundamentals (Codely)": "magenta", "Game Development": "violet",
    "Creative Coding (p5.js)": "rose", "Cryptography": "slate", "Art & Music with Coding": "rose",
    "Blockchain": "purple", "Data Science": "sky", "JavaScript": "charcoal", "AI & ML": "forest",
    "Vernatics (Robotics)": "steel", "Cloud Computing": "sky", "App Development": "indigo",
}
# Students by age group, and the hoodies that would disappear against a background.
STUDENTS = {"a": 4, "b": 4, "c": 4, "d": 3}
CLASHES = {
    "green": {"b2"}, "purple": {"b1"}, "crimson": {"a2", "d3"}, "orange": {"a4", "c3"},
    "teal": {"a3", "c4"}, "magenta": {"b1"}, "violet": {"b1", "c1"}, "rose": {"a2", "d3"},
    "charcoal": {"b4", "d1"}, "forest": {"a3", "b2", "c4"}, "indigo": {"b1", "c1"}, "sky": {"c1"},
    "slate": {"c4"}, "steel": set(), "navy": set(),
}
SUBJECT_ART = {
    "Programming Fundamentals (Codely)": "codely", "Game Development": "game",
    "Creative Coding (p5.js)": "p5", "Cryptography": "cipher", "Blockchain": "chain",
    "Data Science": "chart", "JavaScript": "javascript", "AI & ML": "network",
    "Vernatics (Robotics)": "robot", "Cloud Computing": "cloud", "App Development": "app",
}
TITLE_ART = {
    "Python Programming Concepts": "python", "Python Transition Program": "transition",
    "Python Programming Capstone": "pythonCapstone", "Python Programming Camp": "pythonCamp",
    "Creative Art with Coding": "artwork", "Music Creation with Coding": "music",
    "Art and Music with Coding Camp": "artMusic",
}


def short_title(course: dict) -> str:
    """The name without the closing "Live", which the thumbnail shows as a label instead."""
    title = course["title"]
    return title[: -len(" Live")] if title.endswith(" Live") and course["learningModel"] == "Live" else title


def step(title: str) -> int:
    """1 for fundamentals, 2 intermediate, 3 advanced/capstone, 4 applications."""
    for word, value in (("Intermediate", 2), ("Advanced", 3), ("Capstone", 3), ("Applications", 4)):
        if word in title:
            return value
    return 1


def visual(course: dict, oldest: int) -> str:
    title, subject = short_title(course), course["subject"]
    if title in TITLE_ART:
        return TITLE_ART[title]
    if subject in SUBJECT_ART:
        return SUBJECT_ART[subject]
    if subject == "Coding":
        return f"coding{'Blocks' if oldest <= 6 else 'Text'}{step(title)}"
    prefix = {"Block Coding": "block", "Web Development": "web", "Python": "pyblock"}[subject]
    return f"{prefix}{min(step(title), 3 if prefix == 'web' else 4)}"


def grade_label(grades: list[int]) -> str:
    if not grades:
        return ""
    if len(grades) == 1:
        return f"Grade {grades[0]}"
    if grades == list(range(grades[0], grades[-1] + 1)):
        return f"Grades {grades[0]}–{grades[-1]}"
    return "Grades " + ", ".join(map(str, grades))


def labels(course: dict) -> list[str]:
    """Grades, then learning model, then the language when it is not English."""
    model = re.sub(r"\s*\([^)]*\)", "", course["learningModel"])
    language = course["language"]
    found = [
        grade_label(course["grades"]),
        "" if model == "Not specified" else model,
        course.get("levelLabel") or "",
        "" if language in ("English", "Not specified") else language,
    ]
    return [label for label in found if label]


def design(courses: list[dict]) -> list[dict]:
    """Everything the template needs, with students taking turns within each age group."""
    turns: dict[str, int] = {}
    designs = []
    for course in courses:
        title = short_title(course)
        kicker, big, band, tail = LAYOUTS[title]
        if " ".join(filter(None, [kicker, *big, band, tail])).lower() != title.lower():
            raise SystemExit(f"{course['id']}: the lines in LAYOUTS do not read \"{title}\"")
        grades = course["grades"] or [7]
        middle = (grades[0] + grades[-1]) / 2
        band_key = "a" if middle <= 3 else "b" if middle <= 6.5 else "c" if middle <= 9 else "d"
        color = (
            {1: "green", 2: "purple", 3: "crimson"}[step(title)]
            if course["subject"] == "Coding"
            else SUBJECT_COLOR[course["subject"]]
        )
        people = [f"{band_key}{n}" for n in range(1, STUDENTS[band_key] + 1)]
        while True:
            turn = turns.get(band_key, 0)
            turns[band_key] = turn + 1
            student = people[turn % len(people)]
            if student not in CLASHES[color]:
                break
        if course["id"] == "CRS-048":
            student = "c1"  # the approved sample
        designs.append({
            "id": course["id"], "title": title, "kicker": kicker, "big": big, "band": band, "tail": tail,
            "pills": labels(course), "colors": COLORS[color], "student": student, "art": visual(course, grades[-1]),
        })
    return designs


def render(designs: list[dict], work: Path) -> None:
    """One Chrome page holds several thumbnails under each other; cut it into files."""
    name = designs[0]["id"]
    page = ART_DIR / f".render-{name}.html"  # beside the artwork, so relative paths work
    shot = work / f"{name}.png"
    template = (ART_DIR / "template.html").read_text(encoding="utf-8")
    data = json.dumps(designs, ensure_ascii=False)
    page.write_text(template.replace("/*DATA*/ []", data).replace("/*ROOT*/", "../../"), encoding="utf-8")
    try:
        subprocess.run(
            [CHROME, "--headless=new", f"--user-data-dir={work / ('chrome-' + name)}", "--no-first-run",
             "--allow-file-access-from-files", "--hide-scrollbars", "--force-device-scale-factor=1",
             "--virtual-time-budget=15000", f"--window-size={WIDTH},{HEIGHT * len(designs)}",
             f"--screenshot={shot}", page.as_uri()],
            check=True, capture_output=True, timeout=120,
        )
    finally:
        page.unlink()
    with Image.open(shot) as sheet:
        if sheet.size != (WIDTH, HEIGHT * len(designs)):
            raise SystemExit(f"Unexpected screenshot size {sheet.size}")
        for i, item in enumerate(designs):
            box = (0, i * HEIGHT, WIDTH, (i + 1) * HEIGHT)
            target = OUTPUT_DIR / f"{item['id'].lower()}.jpg"
            sheet.crop(box).convert("RGB").save(target, "JPEG", quality=84, optimize=True, progressive=True)


def main() -> int:
    courses = json.loads(CATALOGUE.read_text(encoding="utf-8"))["courses"] + ROBO_COURSES
    designs = design(courses)
    only = set(sys.argv[1:])
    chosen = [item for item in designs if not only or item["id"] in only]
    if not chosen:
        raise SystemExit("No course with that ID")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    pages = [chosen[i : i + PER_PAGE] for i in range(0, len(chosen), PER_PAGE)]
    work = Path(tempfile.mkdtemp(prefix="course-thumbnails-"))
    try:
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(lambda page: render(page, work), pages))
    finally:
        shutil.rmtree(work, ignore_errors=True)  # Chrome may still be closing its profile

    if not only:
        expected = {f"{item['id'].lower()}.jpg" for item in designs}
        for stale in OUTPUT_DIR.glob("*.jpg"):
            if stale.name not in expected:
                stale.unlink()
        record = {
            "about": "Written by scripts/build-course-thumbnails.py: the words printed on each "
            "public/course-thumbnails/<id>.jpg. Do not edit by hand; run the script after the catalogue changes.",
            "thumbnails": {i["id"]: {"title": i["title"], "labels": i["pills"]} for i in designs},
        }
        RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(chosen)} thumbnails to {OUTPUT_DIR.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
