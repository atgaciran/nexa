import unittest
from datetime import date

from app.ocr.cv_parser import CVParser, experience_months_from_dates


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

    def test_contact_city_from_layout_blocks(self):
        parsed = CVParser.parse_cv_text(
            "<PAGE><BLOCK>Candidate[0,0,50,20]<FORK><BLOCK>## Çankaya / Ankara[0,20,70,30]"
            "<FORK><BLOCK>EĞİTİM[0,70,20,100]<FORK>Üniversite / İstanbul"
        )
        self.assertEqual(parsed["location"], "Ankara")
        self.assertIsNone(CVParser.parse_cv_text("Candidate\nEducation\nUniversity, Ankara")["location"])

    def test_internship_date_range_is_one_month(self):
        parsed = CVParser.parse_cv_text(
            "İŞ VE STAJ DENEYİMLERİ\nT3 Vakfı — Stajyer\nAğustos 2024 - Eylül 2024\n"
            "EĞİTİM\n2020–2028\nGÖNÜLLÜ ÇALIŞMALAR\n2021–2026"
        )
        self.assertEqual(parsed["experience_months"], 1)
        self.assertAlmostEqual(parsed["experience_years"], 1 / 12)

    def test_year_only_range_is_five_years(self):
        parsed = CVParser.parse_cv_text("Work Experience\nEngineer 2023-2028")
        self.assertEqual(parsed["experience_months"], 60)
        self.assertEqual(parsed["experience_years"], 5)

    def test_overlapping_dates_and_ongoing_role(self):
        text = "Experience\nMar 2023 – Sep 2024\n09/2023 - 06/2024\n2024-09 - Present"
        self.assertEqual(experience_months_from_dates(text, date(2025, 3, 10)), 24)

    def test_education_dates_do_not_count(self):
        parsed = CVParser.parse_cv_text("Education\n2019-2025\nProjects\n2020-2028")
        self.assertIsNone(parsed["experience_years"])

    def test_native_layout_recovers_skills_from_columns(self):
        ocr = (
            "Skills\nTeamwork\nLanguages\nEnglish\nLinks\n"
            "C, C#, Python, Java\nProject Management\nTeamwork"
        )
        native = (
            "Skills\nTeamwork\nC, C#, Python, Java\nProject Management\nteamwork\n"
            "Languages\nEnglish\nLinks\nhttps://example.com"
        )
        parsed = CVParser.parse_cv_text(ocr, native)
        self.assertEqual(parsed["skills"], ["C", "C#", "Java", "Project Management", "Python", "Teamwork"])
        self.assertEqual(parsed["raw_text_length"], len(ocr))

    def test_ocr_education_uses_section_and_skills_keep_punctuation(self):
        parsed = CVParser.parse_cv_text(
            "## Hakkımda\nBaşka Üniversite bünyesinde kulüp mentoru\n"
            "## EĞITIM\nAğustos 2022 – Devam Ediyor\nBilgisayar Mühendisliği\n"
            "Örnek Üniversitesi\nOrtalama: 3.34\n"
            "## TEKNİK BECERİLER: C/C++, C#, .NET, CI/CD\n"
            "• Takım Çalışması\n## PROJELER\nBir örnek proje"
        )
        self.assertEqual(parsed["education"], ["Bilgisayar Mühendisliği", "Örnek Üniversitesi"])
        self.assertEqual(parsed["skills"], [".NET", "C", "C#", "C++", "CI/CD", "Takım Çalışması"])

    def test_contact_and_experience_fall_back_to_ocr_without_native_fields(self):
        parsed = CVParser.parse_cv_text(
            "## Çankaya / Ankara\n## Experience\nIntern, August 2024 - September 2024",
            "Skills\nPython",
        )
        self.assertEqual(parsed["location"], "Ankara")
        self.assertEqual(parsed["experience_months"], 1)
