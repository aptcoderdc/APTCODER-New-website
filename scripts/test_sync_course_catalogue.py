"""Tests for building the website catalogue from docs/Course_Catalogue_Website.xlsx
(Course Master (2) sheet)."""

import importlib.util
import unittest
from pathlib import Path


MODULE_PATH = Path(__file__).with_name("sync-course-catalogue.py")
SPEC = importlib.util.spec_from_file_location("sync_course_catalogue", MODULE_PATH)
sync = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(sync)


def row(**overrides):
    base = {
        "Record ID": "CRS-028",
        "Source Sno.": 28,
        "LMS Course Name (original)": "Block-Based Coding Applications (English)",
        'Display Name (cleaned from "New Lesson Name")': "Block-Based Coding Applications",
        "Type": "Course",
        "Subject": "Block Coding",
        "Learning Model": "Not specified",
        "Difficulty": "Not specified",
        "Grade": "Multi-Grade",
        "Live Level": "N/A",
        "Language": "English",
        "LMS Status": "Active",
        "Grades Covered": "10, 11, 12",
        "Age Group": "15-18 years",
        "Course Duration": "3 Months",
        "Number Of Lessons": 12,
        "Planned Sessions": 12,
        "Rate / Session (₹)": 950,
        "Course Price (MRP ₹)": 11400,
        "Extra Sessions Policy": "Included by APTCODER (₹0 extra to student)",
    }
    base.update(overrides)
    return base


class CourseMasterExportTests(unittest.TestCase):
    def test_maps_course_master_fields(self):
        course = sync.row_to_course(row())
        self.assertEqual(course["id"], "CRS-028")
        self.assertEqual(course["title"], "Block-Based Coding Applications")
        self.assertEqual(course["subject"], "Block Coding")
        self.assertNotIn("category", course)
        self.assertEqual(course["programType"], "Course")
        self.assertEqual(course["language"], "English")
        self.assertEqual(course["ageGroup"], "15-18 years")
        self.assertEqual(course["duration"], "3 Months")
        self.assertIsNone(course["liveLevel"])
        self.assertEqual(course["lessons"], 12)
        self.assertFalse(course["offeringApproved"])

    def test_multi_grade_courses_keep_every_grade(self):
        course = sync.row_to_course(row())
        self.assertEqual(course["grades"], [10, 11, 12])
        self.assertEqual((course["gradeFrom"], course["gradeTo"]), (10, 12))

    def test_single_grade_course(self):
        course = sync.row_to_course(row(Grade="Grade 5", **{"Grades Covered": "5"}))
        self.assertEqual(course["grades"], [5])
        self.assertEqual((course["gradeFrom"], course["gradeTo"]), (5, 5))

    def test_grade_column_must_agree_with_grades_covered(self):
        with self.assertRaises(ValueError):
            sync.row_to_course(row(Grade="Grade 5", **{"Grades Covered": "5, 6"}))
        with self.assertRaises(ValueError):
            sync.row_to_course(row(Grade="Multi-Grade", **{"Grades Covered": "5"}))
        with self.assertRaises(ValueError):
            sync.row_to_course(row(**{"Grades Covered": "10, 13"}))

    def test_missing_values_become_not_specified_or_empty(self):
        course = sync.row_to_course(
            row(Language=None, **{"Learning Model": None, "Course Duration": None,
                                  "Age Group": None, "Grades Covered": None,
                                  "Grade": "Not specified"})
        )
        self.assertEqual(course["language"], "Not specified")
        self.assertEqual(course["learningModel"], "Not specified")
        self.assertIsNone(course["duration"])
        self.assertIsNone(course["ageGroup"])
        self.assertEqual(course["grades"], [])

    def test_title_comes_from_display_name_and_falls_back_only_when_empty(self):
        self.assertEqual(sync.row_to_course(row())["source"]["titleFrom"], "Display Name")
        fallback = sync.row_to_course(row(**{'Display Name (cleaned from "New Lesson Name")': None}))
        self.assertEqual(fallback["title"], "Block-Based Coding Applications (English)")
        self.assertEqual(fallback["source"]["titleFrom"], "LMS Course Name")

    def test_missing_subject_stops_the_build(self):
        for subject in (None, "Not specified"):
            with self.assertRaises(ValueError):
                sync.row_to_course(row(Subject=subject))

    def test_route_slugs_are_unique_for_shared_titles(self):
        courses = [sync.row_to_course(row(**{"Record ID": i})) for i in ("CRS-001", "CRS-009")]
        sync.assign_route_slugs(courses)
        self.assertEqual(
            [c["routeSlug"] for c in courses],
            ["block-based-coding-applications-crs-001", "block-based-coding-applications-crs-009"],
        )


class PricingTests(unittest.TestCase):
    def test_maps_lessons_sessions_rate_price_and_policy(self):
        course = sync.row_to_course(row())
        self.assertEqual(course["lessons"], 12)
        self.assertEqual(course["plannedSessions"], 12)
        self.assertEqual(course["ratePerSession"], 950)
        self.assertEqual(course["priceAmount"], 11400)
        self.assertEqual(course["priceDisplay"], "₹11,400")
        self.assertEqual(
            course["extraSessionsPolicy"], "Included by APTCODER (₹0 extra to student)"
        )
        self.assertFalse(course["offeringApproved"])

    def test_capstone_rate(self):
        course = sync.row_to_course(row(Type="Capstone", **{
            "Number Of Lessons": 20, "Planned Sessions": 20,
            "Rate / Session (₹)": 1140, "Course Price (MRP ₹)": 22800,
        }))
        self.assertEqual(course["programType"], "Capstone")
        self.assertEqual((course["ratePerSession"], course["priceDisplay"]), (1140, "₹22,800"))

    def test_numbers_stored_as_floats_or_text_are_read(self):
        course = sync.row_to_course(row(**{
            "Number Of Lessons": 12.0, "Planned Sessions": "12",
            "Rate / Session (₹)": "₹950", "Course Price (MRP ₹)": "11,400",
        }))
        self.assertEqual((course["lessons"], course["priceAmount"]), (12, 11400))

    def test_rupee_formatting(self):
        self.assertEqual(sync.format_rupees(4750), "₹4,750")
        self.assertEqual(sync.format_rupees(57000), "₹57,000")
        self.assertEqual(sync.format_rupees(150000), "₹1,50,000")
        self.assertEqual(sync.format_rupees(950), "₹950")
        self.assertIsNone(sync.format_rupees(None))

    def test_empty_pricing_cells_stay_empty(self):
        course = sync.row_to_course(row(**{
            "Number Of Lessons": None, "Planned Sessions": None, "Rate / Session (₹)": None,
            "Course Price (MRP ₹)": None, "Extra Sessions Policy": None,
        }))
        for key in ("lessons", "plannedSessions", "ratePerSession", "priceAmount",
                    "priceDisplay", "extraSessionsPolicy"):
            self.assertIsNone(course[key], key)

    def test_inconsistent_pricing_stops_the_build(self):
        with self.assertRaises(ValueError):
            sync.row_to_course(row(**{"Planned Sessions": 13}))
        with self.assertRaises(ValueError):
            sync.row_to_course(row(**{"Course Price (MRP ₹)": 12000}))
        with self.assertRaises(ValueError):
            sync.row_to_course(row(**{"Rate / Session (₹)": "about 950"}))


class WorkbookSourceTests(unittest.TestCase):
    def test_reads_course_master_2_sheet(self):
        self.assertEqual(
            sync.WORKBOOK.relative_to(sync.ROOT).as_posix(), "docs/Course_Catalogue_Website.xlsx"
        )
        self.assertEqual(sync.SHEET, "Course Master (2)")
        self.assertEqual(sync.LISTS_SHEETS, ("Lists (2)", "Lists"))
        self.assertEqual(sync.lists_sheet_name(["Lists", "Lists (2)"]), "Lists (2)")
        self.assertEqual(sync.lists_sheet_name(["Course Master (2)", "Lists"]), "Lists")
        with self.assertRaises(ValueError):
            sync.lists_sheet_name(["Course Master (2)"])

    def test_live_level_and_level_headers_are_equivalent(self):
        self.assertEqual(sync.COL_LEVEL, "Live Level")
        self.assertEqual(sync.header_name("Level"), "Live Level")
        self.assertEqual(sync.header_name("Live Level"), "Live Level")
        self.assertEqual(sync.LIST_COLUMNS[sync.COL_LEVEL], "Live Level")
        self.assertIsNone(sync.row_to_course(row(**{"Live Level": "N/A"}))["liveLevel"])
        self.assertEqual(
            sync.row_to_course(row(**{"Live Level": "Level 2"}))["liveLevel"], "Level 2"
        )

    def test_whole_number_cells_are_read_without_decimals(self):
        self.assertEqual(sync.clean(28.0), "28")
        self.assertEqual(sync.row_to_course(row(**{"Source Sno.": 28.0}))["source"]["sourceSno"], "28")

    def test_descriptions_are_merged_by_record_id(self):
        courses = [sync.row_to_course(row(**{"Record ID": i})) for i in ("CRS-001", "CRS-002")]
        missing = sync.apply_descriptions(
            courses, {"CRS-001": {"shortDescription": " Short. ", "overview": "Long text."}}
        )
        self.assertEqual(missing, ["CRS-002"])
        self.assertEqual(courses[0]["shortDescription"], "Short.")
        self.assertEqual(courses[0]["overview"], "Long text.")
        self.assertIsNone(courses[1]["shortDescription"])

    def test_every_workbook_course_has_a_description(self):
        descriptions = sync.load_descriptions()
        for entry in descriptions.values():
            self.assertLessEqual(len(entry["shortDescription"]), 120)
            self.assertTrue(80 <= len(entry["overview"].split()) <= 120)

    def test_workbook_is_opened_read_only(self):
        source = MODULE_PATH.read_text(encoding="utf-8")
        self.assertIn("read_only=True", source)
        self.assertNotIn(".save(", source)


if __name__ == "__main__":
    unittest.main()
