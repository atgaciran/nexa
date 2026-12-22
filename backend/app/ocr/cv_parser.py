import re
import unicodedata
from datetime import date
from typing import Dict, Any, List, Optional

COMMON_SKILLS = [
    "Python", "FastAPI", "Django", "Flask", "PostgreSQL", "MySQL", "MongoDB", "Redis",
    "SQL", "Raw SQL", "Next.js", "React", "TypeScript", "JavaScript", "Tailwind CSS",
    "HTML", "CSS", "Node.js", "Express", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
    "Git", "GitHub", "Linux", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow",
    "Computer Vision", "OCR", "NLP", "Pandas", "NumPy", "Scikit-Learn", "REST API",
    "GraphQL", "Microservices", "CI/CD", "Passlib", "JWT", "Bcrypt", "OpenCV"
]

PHONE_PATTERN = re.compile(r"(?<!\w)(?:(?:\+\d{1,3}|0)[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{2}[ .-]?\d{2}(?!\w)")
EXPERIENCE_PATTERNS = (
    r"(\d+(?:[.,]\d+)?)\s*\+?\s*years?\s+(?:of\s+)?experience",
    r"\bexperience\s*:\s*(\d+(?:[.,]\d+)?)\s*\+?\s*years?\b",
    r"(\d+(?:[.,]\d+)?)\s*\+?\s*yıl(?:lık)?\s+(?:iş\s+)?(?:deneyim|tecrübe)",
    r"\b(?:deneyim|tecrübe)\s*:\s*(\d+(?:[.,]\d+)?)\s*\+?\s*yıl\b",
)

PROVINCES = (
    "Adana Adıyaman Afyonkarahisar Ağrı Aksaray Amasya Ankara Antalya Ardahan Artvin Aydın "
    "Balıkesir Bartın Batman Bayburt Bilecik Bingöl Bitlis Bolu Burdur Bursa Çanakkale Çankırı "
    "Çorum Denizli Diyarbakır Düzce Edirne Elazığ Erzincan Erzurum Eskişehir Gaziantep Giresun "
    "Gümüşhane Hakkari Hatay Iğdır Isparta İstanbul İzmir Kahramanmaraş Karabük Karaman Kars "
    "Kastamonu Kayseri Kırıkkale Kırklareli Kırşehir Kilis Kocaeli Konya Kütahya Malatya Manisa "
    "Mardin Mersin Muğla Muş Nevşehir Niğde Ordu Osmaniye Rize Sakarya Samsun Siirt Sinop "
    "Sivas Şanlıurfa Şırnak Tekirdağ Tokat Trabzon Tunceli Uşak Van Yalova Yozgat Zonguldak"
).split()

WORK_HEADINGS = {
    "experience", "work experience", "professional experience", "employment", "employment history",
    "work history", "work and internship experience", "internships", "internship experience",
    "deneyim", "deneyimler", "is deneyimi", "is deneyimleri", "is ve staj deneyimleri",
    "is ve staj deneyimi", "staj deneyimleri", "staj deneyimi", "stajlar", "mesleki deneyim",
    "profesyonel deneyim",
}
SKILL_HEADINGS = {
    "skills", "technical skills", "core skills", "professional skills", "core competencies",
    "skills and tools", "competencies", "beceri", "beceriler", "teknik beceriler",
    "yetenekler", "yetkinlikler", "teknik yetkinlikler", "bilgisayar becerileri",
}
EDUCATION_HEADINGS = {
    "education", "academic background", "academic qualifications", "educational background",
    "egitim", "egitim bilgileri", "ogrenim", "ogrenim bilgileri", "akademik gecmis",
}
OTHER_HEADINGS = {
    "about", "about me", "summary", "profile", "objective", "hakkimda", "ozet", "profil",
    "projects", "projeler", "contact", "contact information", "iletisim", "iletisim bilgileri",
    "certificates", "certifications", "sertifikalar", "languages", "yabanci dil", "diller",
    "references", "referanslar", "links", "baglantilar", "volunteering",
    "volunteer experience", "gonullu calismalar", "gonulluluk", "achievements", "basarilar",
} | SKILL_HEADINGS | EDUCATION_HEADINGS
EDUCATION_TERM = re.compile(
    r"\b(?:universit\w*|college|polytechnic|bachelor\w*|master\w*|ph\.?d|degree|"
    r"bs in|ms in|lisans|doktora|lisesi|yuksekokul\w*)\b"
)
MONTH_NAMES = (
    ("january", "jan", "ocak", "oca"),
    ("february", "feb", "subat", "sub"),
    ("march", "mar", "mart"),
    ("april", "apr", "nisan", "nis"),
    ("may", "mayis"),
    ("june", "jun", "haziran", "haz"),
    ("july", "jul", "temmuz", "tem"),
    ("august", "aug", "agustos", "agu"),
    ("september", "sep", "sept", "eylul", "eyl"),
    ("october", "oct", "ekim", "eki"),
    ("november", "nov", "kasim", "kas"),
    ("december", "dec", "aralik", "ara"),
)
MONTH_NUMBERS = {name: month for month, names in enumerate(MONTH_NAMES, 1) for name in names}
MONTH = "|".join(sorted(MONTH_NUMBERS, key=len, reverse=True))
YEAR = r"(?:19|20)\d{2}"
NUMERIC_MONTH = r"(?:0?[1-9]|1[0-2])"
DATE_PART = rf"(?:(?:{MONTH})\.?\s+{YEAR}|{NUMERIC_MONTH}[./-]{YEAR}|{YEAR}[./-]{NUMERIC_MONTH}(?!\d)|{YEAR})"
ONGOING = r"(?:present|current|ongoing|now|devam ediyor|devam|halen|gunumuz|simdi)"
DATE_RANGE = re.compile(rf"(?<!\w)({DATE_PART})\s*(?:[-–—]|\bto\b)\s*({DATE_PART}|{ONGOING})(?!\w)")


def fold_tr(value: str) -> str:
    return "".join(
        char for char in unicodedata.normalize("NFKD", value.casefold().replace("ı", "i"))
        if not unicodedata.combining(char)
    )


PROVINCE_BY_NAME = {fold_tr(name): name for name in PROVINCES}


def clean_cv_text(value: str) -> str:
    text = unicodedata.normalize("NFKC", value)
    text = re.sub(r"\[\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\]\s*(?=<FORK>|<BLOCK>|<PAGE>|$)", "", text)
    return re.sub(r"</?(?:PAGE|BLOCK|FORK)>", "\n", text, flags=re.I).replace("**", "")


def heading_name(line: str) -> str:
    return fold_tr(line.strip(" \t#*:–—-")).strip()


def section_lines(text: str, headings: set[str]) -> list[str]:
    lines = []
    in_section = False
    for line in text.splitlines():
        title, separator, content = line.partition(":")
        heading = heading_name(title)
        if heading in WORK_HEADINGS | OTHER_HEADINGS:
            in_section = heading in headings
            if in_section and separator and content.strip():
                lines.append(content.strip())
        elif line.lstrip().startswith("#"):
            in_section = False
        elif in_section and line.strip():
            lines.append(line.strip())
    return lines


def listed_skills(text: str) -> dict[str, str]:
    skills = {}
    for line in section_lines(text, SKILL_HEADINGS):
        _, separator, items = line.partition(":")
        if separator and re.search(r"[A-Za-z]", items) and not items.startswith("//"):
            line = items
        for item in re.split(r"[,;|•▪●]|\s+/\s+|(?<=\bC)/(?=C[+#])", line, flags=re.I):
            skill = re.sub(r"^\d+[.)]\s+", "", item.strip(" \t-*–—")).strip()
            if (0 < len(skill) <= 80 and len(skill.split()) <= 8
                    and not re.search(r"@|://", skill) and any(char.isalpha() for char in skill)):
                skills.setdefault(fold_tr(skill), skill)
    return skills


def education_entries(text: str) -> list[str]:
    entries = {}
    for line in section_lines(text, EDUCATION_HEADINGS):
        entry = line.strip(" \t-*•")
        normalized = fold_tr(entry)
        if (any(char.isalpha() for char in entry)
                and not DATE_RANGE.fullmatch(normalized)
                and not re.match(r"^(?:gpa|cgpa|ortalama|not ortalamasi)\b", normalized)):
            entries.setdefault(normalized, entry)
    return list(entries.values())


def month_index(value: str) -> int:
    year = int(re.search(YEAR, value).group())
    rest = re.sub(YEAR, "", value).strip(" ./-")
    month = int(rest) if rest.isdigit() else MONTH_NUMBERS.get(rest, 1)
    return year * 12 + month - 1


def experience_months_from_dates(text: str, today: Optional[date] = None) -> Optional[int]:
    today = today or date.today()
    in_experience = False
    section = []
    sections = []
    for line in text.splitlines():
        heading = heading_name(line)
        if heading in WORK_HEADINGS or heading in OTHER_HEADINGS:
            if section:
                sections.append(" ".join(section))
                section = []
            in_experience = heading in WORK_HEADINGS
        elif in_experience:
            section.append(fold_tr(line))
    if section:
        sections.append(" ".join(section))

    periods = []
    now = today.year * 12 + today.month - 1
    for section in sections:
        for start, end in DATE_RANGE.findall(section):
            first = month_index(start)
            last = now if re.fullmatch(ONGOING, end) else month_index(end)
            if last > first:
                periods.append((first, last))
    if not periods:
        return None

    total = 0
    periods.sort()
    first, last = periods[0]
    for start, end in periods[1:]:
        if start > last:
            total += last - first
            first, last = start, end
        else:
            last = max(last, end)
    return total + last - first


class CVParser:
    """
    Parses unstructured Markdown/Text generated by Unlimited-OCR
    into structured candidate profile attributes.
    """

    @staticmethod
    def extract_email(text: str) -> Optional[str]:
        match = re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", text)
        return match.group(0) if match else None

    @staticmethod
    def extract_phone(text: str) -> Optional[str]:
        match = PHONE_PATTERN.search(text)
        return match.group(0) if match else None

    @staticmethod
    def extract_skills(text: str, layout_text: str = "") -> List[str]:
        skills = listed_skills(layout_text) or listed_skills(text)
        if skills:
            return sorted(skills.values(), key=fold_tr)
        found_skills = set()
        for skill in COMMON_SKILLS:
            if re.search(rf"(?<!\w){re.escape(skill)}(?!\w)", text, re.IGNORECASE):
                found_skills.add(skill)
        return sorted(list(found_skills))

    @staticmethod
    def estimate_experience_years(text: str) -> Optional[float]:
        for pattern in EXPERIENCE_PATTERNS:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return float(match.group(1).replace(",", "."))
        months = experience_months_from_dates(clean_cv_text(text))
        return months / 12 if months is not None else None

    @staticmethod
    def extract_location(text: str) -> Optional[str]:
        header = []
        for line in text.splitlines():
            if heading_name(line) in WORK_HEADINGS | OTHER_HEADINGS:
                break
            if line.strip():
                header.append(line)
            if len(header) == 12:
                break

        for line in header:
            label = re.search(r"(?:^|[|•])\s*[-*#]*\s*(?:location|city|konum|şehir|adres|address)\s*:\s*([^\n|•]{1,150})", line, re.I)
            if label:
                location = label.group(1).strip()
                for part in reversed(re.split(r"[,;/]", location)):
                    city = PROVINCE_BY_NAME.get(fold_tr(part.strip()))
                    if city:
                        return city
                return location

        for line in header:
            for contact in re.split(r"[|•]", line):
                parts = re.split(r"[,/]", contact.strip(" \t#*–—-"))
                if len(parts) <= 3 and all(re.fullmatch(r"[^\W\d_]+(?:[ \t]+[^\W\d_]+){0,2}", part.strip()) for part in parts):
                    for part in reversed(parts):
                        city = PROVINCE_BY_NAME.get(fold_tr(part.strip()))
                        if city:
                            return city
        return None

    @staticmethod
    def parse_cv_text(raw_text: str, layout_text: str = "") -> Dict[str, Any]:
        """
        Main entry point for extracting structured candidate details
        from the Unlimited-OCR raw text.
        """
        text = clean_cv_text(raw_text)
        layout_text = clean_cv_text(layout_text)
        experience_years = CVParser.estimate_experience_years(layout_text)
        if experience_years is None:
            experience_years = CVParser.estimate_experience_years(text)
        education = education_entries(layout_text) or education_entries(text)
        if not education and not section_lines(text, EDUCATION_HEADINGS):
            education = list(dict.fromkeys(
                line.strip() for line in text.splitlines()
                if EDUCATION_TERM.search(fold_tr(line)) and heading_name(line) not in EDUCATION_HEADINGS
            ))

        return {
            "email": CVParser.extract_email(text),
            "phone": CVParser.extract_phone(text),
            "location": CVParser.extract_location(layout_text) or CVParser.extract_location(text),
            "skills": CVParser.extract_skills(text, layout_text),
            "experience_years": experience_years,
            "experience_months": round(experience_years * 12) if experience_years is not None else None,
            "education": education,
            "raw_text_length": len(raw_text),
        }

