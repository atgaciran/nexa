import unittest

from app.ocr.cv_parser import CVParser


class CVParserTests(unittest.TestCase):
    def test_turkish_cv_fields(self):
        parsed = CVParser.parse_cv_text(
            "Konum: İstanbul | Türkiye\nTelefon: +90 (532) 123 45 67\n"
            "2,5 yıllık iş deneyimi\nBoğaziçi Üniversitesi - Lisans\nPython ve PostgreSQL"
        )
        self.assertEqual(parsed["location"], "İstanbul")
        self.assertEqual(parsed["phone"], "+90 (532) 123 45 67")
        self.assertEqual(parsed["experience_years"], 2.5)
        self.assertEqual(parsed["education"], ["Boğaziçi Üniversitesi - Lisans"])
        self.assertEqual(parsed["skills"], ["PostgreSQL", "Python"])

    def test_english_cv_and_missing_location(self):
        parsed = CVParser.parse_cv_text(
            "contact@example.com\n+1 (415) 555-0123\nExperience: 5+ years\n"
            "University of Example, Bachelor of Science"
        )
        self.assertEqual(parsed["email"], "contact@example.com")
        self.assertEqual(parsed["phone"], "+1 (415) 555-0123")
        self.assertEqual(parsed["experience_years"], 5)
        self.assertIsNone(parsed["location"])

    def test_phone_does_not_span_lines(self):
        self.assertIsNone(CVParser.extract_phone("555\n123\n4567"))
