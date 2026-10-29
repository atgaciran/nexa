# Nexa HR Management System - Proje Geliştirme Oturum Günlüğü (session.md)

Bu dosya, Nexa projesi süresince gerçekleştirilen tüm geliştirme oturumlarını (session), yapılan teknik değişiklikleri, alınan mimari kararları ve bir sonraki adımları kayıt altına almak için tutulmaktadır.

---

## 📌 Oturum 1: Backend Altyapısı, Raw SQL Mimarisi & Baidu Unlimited-OCR Entegrasyonu
- **Tarih:** 29 Ekim 2026
- **Geliştiriciler:** Yakup Karataş (Backend, AI/OCR & Yapısal SQL) & Senior Developer AI Assistant
- **Odak Noktası:** Proje başlangıç altyapısı, Baidu Unlimited-OCR entegrasyonu, Raw SQL query yükleyicisi, Passlib güvenlik katmanı ve REST API uç noktaları.

### 🎯 Yapılan İşler ve Kazanımlar

#### 1. Görev Dağılımı ve Mimari İlkelerin Belirlenmesi
* **Yakup Karataş (Backend & AI):**
  - FastAPI mimarisi ve Passlib/JWT güvenlik katmanı.
  - Baidu Unlimited-OCR model entegrasyonu ve CV işleme/parse pipeline'ı.
  - PostgreSQL DDL şeması, auth ve OCR ingestion SQL sorguları.
* **Tolga Seymen (Frontend & UI):**
  - Next.js ve Tailwind CSS arayüzleri.
  - Aday paneli, filtreleme, mülakat takvimi ve test atama arayüz-tetiklemeli SQL sorguları.
* **Temel Kural:** Projede hiçbir ORM (SQLAlchemy ORM vb.) veya sorgu sihirbazı kullanılmayacak, tüm SQL sorguları **Raw SQL (Saf SQL)** olarak manuel yazılacaktır.

#### 2. Baidu Unlimited-OCR Entegrasyonu
* `https://github.com/baidu/Unlimited-OCR.git` deposu projeye `backend/third_party/Unlimited-OCR` yoluna entegre edildi.
* **OCR Modülü (`backend/app/ocr/`):**
  - `preprocessor.py`: Yüklenen PDF ve görsel formatındaki CV'leri Unlimited-OCR modelinin beklediği `page_*.jpg` formatına dönüştüren PyMuPDF tabanlı ön işleyici.
  - `unlimited_ocr_engine.py`: Baidu Unlimited-OCR-2 için SGLang sunucu modu, PyTorch/Transformers modu ve GPU olmayan ortamlarda kesintisiz geliştirme sağlayan yerel fallback motoru.
  - `cv_parser.py`: OCR'dan çıkan metin/markdown içeriğinden ad-soyad, e-posta, telefon, eğitim ve teknik yetenekleri (Python, FastAPI, SQL, Next.js vb.) ayıklayan parser.

#### 3. PostgreSQL Raw SQL & Dosya Yapısı
* Kullanıcının isteği doğrultusunda SQL dosyaları şablon olarak oluşturulup **boş bırakıldı**:
  - `database/schema/01_init_schema.sql` (DDL şeması)
  - `database/queries/auth.sql` (Kullanıcı doğrulama ve kayıt)
  - `database/queries/ocr.sql` (OCR sonuç kaydı ve aday güncelleme)
  - `database/queries/applicants.sql` (Aday yönetimi)
  - `database/queries/tests.sql` (Teknik test atama)
  - `database/queries/interviews.sql` (Mülakat planlama)
* `database/SQL_QUERIES_GUIDE.md`: Yakup ve Tolga'nın ilgili dosyalara yazacağı tüm sorguları detaylı parametreleriyle (`$1, $2, ...`) açıklayan kılavuz doküman oluşturuldu.
* `backend/app/db/sql_loader.py`: SQL dosyalarındaki `-- name: query_name` etiketlerini çalışma anında dinamik olarak okuyan SQL yöneticisi yazıldı.
* `backend/app/db/session.py`: Asenkron, yüksek performanslı PostgreSQL bağlantı havuzu (`asyncpg`) kuruldu.
* `backend/app/db/init_db.py`: `01_init_schema.sql` dosyasını veritabanında çalıştıran kurulum betiği yazıldı.

#### 4. FastAPI Backend & Güvenlik Katmanı
* **Passlib & JWT (`backend/app/core/security.py`):**
  - Passlib `bcrypt` algoritması ile parola hashleme ve doğrulama.
  - Güvenli JWT access token üretimi ve çözümlenmesi.
* **REST API Endpoint'leri (Toplam 19 Uç Nokta):**
  - `/api/v1/auth`: Kayıt olma, giriş yapma, mevcut kullanıcı bilgisi.
  - `/api/v1/applicants`: Aday listeleme, ekleme, detay görüntüleme, durum güncelleme, silme.
  - `/api/v1/ocr`: CV yükleme (`upload-cv/{applicant_id}`), OCR çalıştırma, ayrıştırılmış verileri kaydetme ve sonuç getirme.
  - `/api/v1/tests`: Test atama, test sonuçları ve puanlama.
  - `/api/v1/interviews`: Mülakat planlama, takvim ve değerlendirme/not güncelleme.
* OpenAPI/Swagger dokümantasyonu (`/api/v1/docs`) ve CORS yapılandırması Next.js frontend ile uyumlu hale getirildi.

#### 5. Ortam ve Dokümantasyon
* `backend/requirements.txt`, `.env.example`, `.env` ve kök dizin `.gitignore` oluşturuldu.
* Ana `README.md` projenin tüm mimarisini kapsayacak şekilde güncellendi.

---

### 📋 Sonraki Oturum (Session 2) Yol Haritası
1. PostgreSQL'de `nexa_db` veritabanının oluşturulması.
2. Yakup'un `database/SQL_QUERIES_GUIDE.md` kılavuzundaki DDL ve sorguları ilgili dosyalara eklemesi.
3. `python -m app.db.init_db` çalıştırılarak veritabanı tablolarının üretilmesi.
4. Tolga'nın Next.js frontend tarafındaki API entegrasyonu ve arayüz DQL sorgularının bağlanması.
5. Örnek bir PDF CV yüklenerek Baidu Unlimited-OCR uçtan uca testinin gerçekleştirilmesi.

