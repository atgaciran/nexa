# Nexa HR Management System - Proje Geliştirme Oturum Günlüğü (session.md)

Bu dosya, Nexa projesi süresince gerçekleştirilen tüm geliştirme oturumlarını (session), yapılan teknik değişiklikleri, alınan mimari kararları ve bir sonraki adımları kayıt altına almak için tutulmaktadır.

---

## CURRENT SQL TASK OWNERSHIP (supersedes older general checklist)

### 22 Aralık 2026 — Son sprint: kayıt migrasyonu, DeepSeek OCR ve CV filtreleri

- Yerel `nexa_db` üzerinde yalnızca `interview_recordings` tablosu ve ilgili indeks uygulandı. Video yükleme dizini Git kapsamı dışında tutuluyor. Tolga'nın 25 testlik paketi migrasyondan sonra bu makinede de geçti.
- DeepSeek'in doğrudan PDF/görsel OCR endpoint'i eklendi. Mevcut yerel ayarlar korunuyor. DeepSeek'i seçmek için `backend/.env` içinde `DEEPSEEK_API_KEY` alanını doldurup `OCR_ENGINE=deepseek` ayarlayın ve backend'i yeniden başlatın. Bu mod CV dosyasını DeepSeek'e gönderir. Sağlayıcıya gerçek çağrıyla doğrulama için kişisel veri içermeyen örnek bir CV kullanın. API anahtarı Git'e eklenmez.
- Aday Yönetimi ekranındaki CV filtreleri, adayın en güncel OCR sonucuna göre konum, virgülle ayrılan beceriler, minimum deneyim, eğitim ve ham metinde arama sunar. Tüm seçili koşullar birlikte uygulanır. SQL filtreleri sayfalama öncesinde çalışır ve eşleşen bir adayın detayı ilk yüklenen listede bulunmasa da açılabilir.
- Son yeniden çalıştırmada `NEXA_TEST_DB=1` ile 32 backend testi geçti. Next.js production derlemesi başarılı oldu. FastAPI ve Next.js yeniden başlatıldı, `/health` PostgreSQL bağlantısını ve DeepSeek modunu doğruladı. Next.js API yönlendirmesi de HTTP 200 döndü. DeepSeek zaman aşımı ve eksik anahtar senaryoları taklit sağlayıcı yanıtlarıyla test edildi.
- Geçici PostgreSQL ortamıyla production tarayıcı provasında TR/EN, İstanbul ve Python filtrelerinin Ankara kaydını dışarıda bırakması ve ilk sayfada olmayan aday detayının açılması doğrulandı. Ayrı kayıt provasında sentetik görüntüyle tarayıcı kaydı, yükleme, oynatma, indirme ve silme geçti.
- Gerçek DeepSeek çağrısı iki sayfalık CV ile tekrarlandı. İletişim bölümünden Ankara, iş ve staj tarih aralıklarından toplam 2 ay çıkarıldı. Ankara ve minimum 2 ay birlikte eşleşti. Ankara ve minimum 3 ay ile İstanbul ve minimum 2 ay ayrı ayrı denendi ve ikisi de adayı dışarıda bıraktı. Test adayı ve test CV'si geçiciydi. Ayrıştırıcı testlerinde Ağustos 2024–Eylül 2024 aralığı 1 ay, 2023–2028 aralığı 5 yıl olarak doğrulandı.
- Aday detayı deneyimi yıl ve ay olarak gösterir. Aday listesindeki minimum deneyim alanı yıl veya ay kabul eder. Eski OCR kayıtlarını yeni konum ve deneyim alanlarıyla güncellemek için adayın CV'yi yeniden yüklemesi gerekir. Mevcut kayıtlar toplu olarak yeniden işlenmedi.
- **Tolga için devir notu.** Bu sprintte OCR veya CV filtreleri için kalan bir frontend/backend geliştirmesi yok. RTX 4060 ile yerel CUDA OCR doğrulaması aşağıdaki oturumda tamamlandı. Sunumdan önce iki cihazla HTTPS üzerinden gerçek LiveKit görüşmesi, kamera/mikrofon ve görüşme kaydı akışını birlikte prova edelim. Bu son yeniden çalıştırmada iki cihazlı prova yapılmadı.

### 22 Aralık 2026 — Tolga devir doğrulamaları (yerel DB migrasyonu + RTX 4060 CUDA Unlimited-OCR-2)

- **Yerel `nexa_db` artımlı şema güncellemesi ve 24/24 test:** Mevcut veritabanında `01_init_schema.sql` baştan çalıştırılmadan yalnızca eksik artımlı DDL blokları uygulandı (`exam_assignments.answers` sütunu, `applicant_comments` tablosu ve `uq_exam_assignments_open_attempt` koşullu benzersiz indeksi; çakışan açık deneme sayısı `0`). Ardından `NEXA_TEST_DB=1` ile tüm backend test paketi çalıştırıldı ve **24/24 test OK** (`16.960s`) olarak doğrulandı.
- **CUDA & PyTorch GPU doğrulaması (`NVIDIA GeForce RTX 4060 Laptop GPU`, 8 GB VRAM):** `backend/.venv` (Python 3.14) içine `torch==2.11.0+cu128`, `torchvision==0.26.0+cu128`, `transformers==4.52.1`, `triton-windows==3.6.0.post26`, `accelerate`, `safetensors`, `einops`, `timm`, `sentencepiece`, `addict`, `easydict` kuruldu. PyTorch CUDA tensör çarpımı GPU üzerinde doğrulandı (`shape=(512, 512), dtype=torch.bfloat16`).
  - *Uyumluluk notu:* `baidu/Unlimited-OCR-2` özel model kodu `transformers 5.x`'te kaldırılan `is_torch_fx_available` import'unu ve Triton 3.9'da kaldırılan `tl.make_block_ptr` API'sini kullandığı için Windows CUDA ortamında `transformers==4.52.1` ve `triton-windows==3.6.0.post26` (ayrıca `kernels` olmadan) sürümleri sabitlenerek çalıştırıldı.
- **Gerçek `baidu/Unlimited-OCR-2` CUDA doğrulaması (Nexa `DocumentPreprocessor` → `UnlimitedOCREngine(mode="transformers")` → `CVParser`):**
  - **Örnek PNG CV (1 sayfa):** `model_version="baidu/Unlimited-OCR-2"`, süre **`52.75s`** (soğuk model yükleme + ilk Triton JIT derleme dahil), tepe VRAM **`6933.4 MB`**, çıkarılan metin uzunluğu **`984` karakter**. Ayrıştırılan alanlar: `email="tolga.seymen@example.com"`, `phone="+90 532 456 78 90"`, `skills=["Docker", "FastAPI", "Git", "Next.js", "PostgreSQL", "Python", "React", "SQL", "TypeScript"]`, `experience_years=6.0`.
  - **Örnek Taranmış PDF CV (1 sayfa, gömülü metin katmanı = `0` karakter):** `model_version="baidu/Unlimited-OCR-2"`, süre **`31.16s`** (sıcak GPU çıkarımı), tepe VRAM **`6933.4 MB`**, çıkarılan metin uzunluğu **`984` karakter**. Ayrıştırılan alanlar PNG çıktısıyla birebir aynı şekilde doğrulandı (`PyMuPDF` yedeğine düşmeden gerçek model çalıştı).
  - *Gözlem (ilerideki OCR parser optimizasyonu için):* `baidu/Unlimited-OCR-2` çıktısı `<PAGE><BLOCK>text[x1,y1,x2,y2]<FORK>...` yerleşim etiketleriyle dönüyor; `CVParser` `email`, `phone`, `skills` ve `experience_years` alanlarını eksiksiz yakalarken `location` (`None`) ve `education` (`[]`) alanları etiket temizliği ve parser kuralı genişletmesi için adaydır.
- **Online Mülakat Video Kayıt Altyapısı (`interview_recordings`):**
  - `database/schema/01_init_schema.sql` içine `interview_recordings` tablosu ve `idx_interview_recordings_interview_id` indeksi eklendi; yerel `nexa_db` veritabanına artımlı olarak uygulandı. Güncel ER diyagramı (`nexa_er_diagram.drawio.xml`) **11 tablo ve 15 yabancı anahtar** olacak şekilde güncellendi.
  - `database/queries/interviews.sql` içine 4 yeni Raw SQL sorgusu eklendi (`insert_interview_recording`, `list_interview_recordings`, `get_interview_recording_by_id`, `delete_interview_recording`); toplam Raw SQL sorgu sayısı **51** oldu.
  - Backend'de `uploads/recordings/` altına `.webm`/`.mp4` (max 250 MB) yükleme, listeleme, `<video>` akışı/indirme ve silme uçları eklendi (`POST/GET /api/v1/interviews/{interview_id}/recordings`, `GET /api/v1/interviews/recordings/{recording_id}/file`, `DELETE /api/v1/interviews/recordings/{recording_id}`).
  - Canlı görüşme odasında (`room/[id]`) Admin ve Teknik Sorumlu için **"Kaydı Başlat / Durdur"** butonu (canlı süre sayacı ile, durdurulunca otomatik sunucuya ve DB'ye yüklenir) ve toplantı detay sayfasında (`meetings/[id]` ve `tech-meetings/[id]`) dahili `<video>` oynatıcı + İndir/Sil kartı eklendi.
  - Yeni `test_interview_video_recording_lifecycle` testiyle birlikte `NEXA_TEST_DB=1` backend test paketi **25/25 OK** (`19.528s`) geçti.
- **Arayüz TR / EN Çoklu Dil Desteği & Profil Avatarı:**
  - `LanguageContext` + `trToEn.ts` sözlüğü ve `LanguageSwitcher` (`TR | EN`) bileşeni eklendi; Header ve Login ekranına yerleştirildi. LiveKit oda kontrolleri dahil tüm ekranlar anında TR ↔ EN geçiş yapıyor (otomatik taramada 0 eksik metin, `npx tsc --noEmit` 0 hata).
  - Header ve Profilim sayfasındaki profil avatarları gradyan yerine düz `#0d428c` yapıldı.
- **Yakup'a Not — Pull Sonrası DB Güncellemesi & Demo Denemesi (Sunum Provası):**
  - *Yerel DB artımlı güncelleme:* `git pull` sonrası mevcut `nexa_db` üzerinde `01_init_schema.sql` baştan çalıştırılmadan yalnızca `interview_recordings` tablosunu (`CREATE TABLE IF NOT EXISTS interview_recordings ...`) ve `idx_interview_recordings_interview_id` indeksini uygulayıp `NEXA_TEST_DB=1` ile **25/25** testin geçtiğini doğrulayabilirsin.
  - *Birlikte Demo Provası Kontrol Listesi:*
    1. **Admin girişi & TR/EN kontrolü:** `admin@nexa.com` ile giriş yap, Header'dan `TR | EN` geçişini kontrol et.
    2. **Aday ekleme & Davet akışı:** Yeni aday ekle, **Form Gönder** ile davet bağlantısı üret.
    3. **Aday ilk girişi (KVKK + CV + OCR):** Davet linkinden aday şifresini belirlesin → ilk girişte zorunlu **KVKK pop-up** onayı → CV yükleme (metin PDF için `OCR_ENGINE="auto"`, gerçek RTX 4060 GPU `baidu/Unlimited-OCR-2` gösterimi için Tolga makinesinde `OCR_ENGINE="transformers"`).
    4. **Sınav & Teknik Sorumlu incelemesi:** Adaya sınav ata → aday sınavı çözsün → Teknik Sorumlu/Admin cevap karşılaştırmasını açsın, gerekirse **Ek Hak Ver** ve bağımsız yorum + 1-5 değerlendirme eklesin.
    5. **Online Mülakat + Video Kaydı:** Mülakat planla → Admin ve Aday aynı LiveKit odasına girsin → Admin **"Kaydı Başlat"** ile kısa bir kayıt alıp durdursun → **Toplantı Detayları** ekranında kaydedilen videoyu oynatıp notlar ve puan ortalamalarıyla birlikte doğrula.

### 19 Aralık 2026 — Oturum 6 doğrulaması ve sınav ek hakkı

- Yerel nexa_db üzerinde exam_assignments.answers ve applicant_comments değişiklikleri uygulandı. Güncel 47 sorgunun hazırlanması, davet, bağımsız yorumlar, sınav cevabı inceleme ve LiveKit oda yetkileri PostgreSQL testlerine dahil edildi.
- Adayın varsayılan sınav hakkı bir deneme. Admin, tamamlanan bir denemenin ardından aday detayındaki Ek Hak Ver işlemiyle yeni bir deneme açabilir. Önceki cevaplar ve puan korunur. Eşzamanlı ilk atama ve ek hak taleplerinde PostgreSQL yalnız bir işlemin başarılı olmasına izin verdi.
- Sınav SQL güncellemesi tamamlandı. uq_exam_assignments_open_attempt koşullu benzersiz indeksi şemaya ve yerel nexa_db veritabanına uygulandı. unassign_exam_from_applicant yalnızca açık denemeleri kaldırıyor ve atanmış sınav sayısını güncelliyor. Bitmiş denemelerin puanı, cevapları ve tamamlanan sınav sayısı korunuyor. SQL ve API regresyonları dahil 24 test ile Next.js production derlemesi geçti.
- Başka bir mevcut veritabanı eski şemadaysa `01_init_schema.sql` içindeki `answers` sütununu ekleyen ALTER TABLE, `applicant_comments` tablosunu oluşturan CREATE TABLE ve açık deneme indeksini oluşturan CREATE UNIQUE INDEX bloklarını uygulayın. Mevcut enum'lar nedeniyle başlangıç şemasının tamamını mevcut veritabanında tekrar çalıştırmayın. İndeks eklenmeden önce aynı aday ve sınav için birden fazla açık deneme varsa kayıtları inceleyin.
- OCR yüklemesi 10 MiB, 10 PDF sayfası ve 16 megapiksel ile sınırlı. Metin PDF yedeği model alanına PyMuPDF kaydeder. Taranmış belge model gerektirir. SGLang bağlantı/okuma sınırları 3 ve 45 saniye. Yapay zekâ modeliyle gerçek tarama testi açık.
- LiveKit ayarları backend/.env üzerinden okunuyor. Gerçek, salt okunur LiveKit RoomService doğrulaması 200 döndü. İki izole Edge oturumunda admin ve aday gerçek odaya katıldı, sentetik kamera ve mikrofon akışları çift yönlü alındı. Görüşme kapatıldıktan sonra aday için yeni oda token'ı 400 döndü. Bu prova iki tarayıcı oturumuyla aynı makinede yapıldı.
- Next.js production derlemesi ve geçici PostgreSQL veritabanıyla gerçek Next.js proxy → FastAPI HTTP provası geçti. Provada admin aday ve davet oluşturdu, aday KVKK onayı verip PDF yükledi ve sınavı tamamladı, admin ek hak verdi, teknik sorumlu eski cevapları inceleyip yorum ekledi.
- Güncel ER diyagramı nexa_er_diagram.drawio.xml dosyasında. 10 tablo ve 13 yabancı anahtar güncel DDL ile karşılaştırıldı.
- Adminin Ek Hak Ver işlemi ve teknik sorumlunun salt okunur cevap inceleme ekranı production tarayıcı provasında doğrulandı.
- Tek açık teknik doğrulama, Tolga'ya devir: CUDA destekli OCR ortamında Unlimited-OCR-2'yi çalıştır ve Nexa üzerinden örnek taranmış PDF ile PNG yükleyerek gerçek model çıktısını doğrula. Önce PyTorch'un CUDA aygıtında bir tensör işlemi yapabildiğini kontrol et. Ardından metni, ayrıştırılan alanları, gerçek model etiketini ve işlem süresini kaydet. Yerel PyMuPDF doğrulaması tamamlandı. Geliştirme makinesindeki CUDA paket indirmesi ilerlemediği için GPU ve gerçek model çalışması doğrulanmadı.

### 16 Aralık 2026 — Tolga sorgularının canlı kontrolü ve backend devamı

#### Manuel düzeltmeler sonrası backend tamamlaması

- Son doğrulama: `NEXA_TEST_DB=1` ile 17/17 test başarılı, expectedFailure yok. Test verileri rollback edildi. Bu testler tarayıcı/full-stack veya gerçek AI model doğrulaması değildir.

- Yakup `unassign_exam_from_applicant`, `delete_exam` ve `get_exam_by_id` değişikliklerini manuel yazdı. Atama kaldırma ve sınav silme sayaç testleri geçti; başka sınava ait atamaların korunması da test edildi. Önceki expectedFailure işareti kaldırıldı.
- `get_exam_by_id` soru listesini döndürüyor. `ExamDetailResponse` / `ExamQuestionDetailResponse` yalnız admin/teknik sorumlu detay endpoint'inde kullanılıyor; aday solve modeli doğru cevap indeksini içermiyor. PATCH yanıtı da güncel soruları ve sayıyı döndürüyor.
- `DatabasePool.transaction()` eklendi. Sınav oluşturma + sorular ve sınav güncelleme + soruları değiştirme aynı bağlantı/transaction içinde çalışıyor. SQL hatası enjekte eden test, başarısız oluşturmada sınav kaydının kalmadığını, başarısız güncellemede eski başlık ve soruların korunduğunu denetliyor.
- Kalan frontend işleri Tolga'da: CV upload/download/OCR görünümü, mülakat durum güncellemeleri, kullanıcı hata/yükleniyor bildirimleri ve remote browser doğrulaması. Seed script hazırlanmıştır; kalıcı demo hesaplarını oluşturmak için backend dizininde `python -m app.db.seed_db` komutu ayrıca çalıştırılmalıdır.
- Açık kararlar: yinelenen sınav atamasına izin politikası, gerçek OCR model runtime'ı ve Jitsi/LiveKit seçimi. Bu kararlar veya gerçek model testleri tamamlanmış sayılmamalıdır. Aşağıdaki manuel iş listesinde 1, 2, 4 ve transaction maddesi tamamlandı; 3 numaralı yinelenen atama politikası açıktır.

- Oturum 4/5'teki 25 sorgu ve remote frontend hazırlığı incelendi. Artık toplam 44 sorgu yükleniyor ve PostgreSQL `prepare()` kontrolünden geçiyor. Önceki "Tolga'nın sorguları bekleniyor" notları tarihsel durumdur.
- Canlı HTTP + PostgreSQL testleri aday CRUD/filtreleme/KVKK, sınav CRUD/soru değiştirme/atama/çözme/puanlama/tekrar gönderim, mülakat planlama/listeleme/statü ve seed idempotence akışlarına genişletildi. Test kayıtları rollback edilir; kalıcı demo kullanıcıları oluşturulmadı.
- Sınav puanlamasında gerçek hata bulundu: JSONB soru ID'si metin, gönderilen cevap sözlüğündeki anahtar UUID idi; doğru cevaplar 0 puan alıyordu. Backend UUID karşılaştırması düzeltildi ve doğru cevapların 100 puan aldığı doğrulandı. Soru değişiminden sonra eski questionCount dönmesi de backend yeniden okumasıyla düzeltildi.
- `GET /api/v1/ocr/download-cv/{applicant_id}` eklendi. Dosya upload dizini içinde olmalı; admin/teknik sorumlu veya adayın kendi kaydı erişebilir. Aynı sahiplik kontrolü OCR yükleme/sonuç uçlarına uygulandı. Gerçek PDF byte indirmesi ve yabancı aday için 403 test edildi.
- `python -m app.db.seed_db` komutu eklendi. Yeni demo kullanıcı parolası terminalde gizli olarak sorulur veya `NEXA_SEED_PASSWORD` değişkeninden alınır. Mevcut hesaplar/parolalar korunur; işlem transaction içindedir. `admin@nexa.com`, `teknik@nexa.com`, `aday@nexa.com`, aday profili ve iki demo kriteri oluşturur. Script kalıcı veritabanında henüz çalıştırılmadı; idempotence rollback testinde doğrulandı.
- Trigger ile kabul edilen aday için mevcut SQL'in ilk şifresi `Nexa2026!`; seed komutuyla seçilen parola bundan ayrıdır. Bu ortak ilk şifre yalnızca demo davranışıdır; gerçek kullanım için kişisel davet/şifre belirleme akışı gerekir. Trigger SQL'i değiştirilmedi.
- Gerçek yapılandırılmış OCR motoru (`auto`) ile üretilen PDF denendi: metin başarıyla çıkarıldı fakat fallback kullanıldı. SGLang/Transformers görüntü OCR başarısı doğrulanmış değildir.
- Eski `database/SQL_QUERIES_GUIDE.md` başına arşiv uyarısı eklendi. SQL dosyalarındaki sorgular değiştirilmedi.
- Son test sonucu: 15 test çalıştı; 14 başarılı, sayaç tutarsızlığını belgeleyen 1 expectedFailure. Python sözdizimi, `pip check` ve `git diff --check` kontrolleri geçti. Bu sonuç tüm projenin hatasız olduğu anlamına gelmez; aşağıdaki SQL bulguları ve browser/model testleri açıktır.

#### Sıradaki manuel SQL işleri / açık bulgular

1. `unassign_exam_from_applicant`: tamamlanmış sınav kaldırıldığında assigned_exams_count 0 olurken completed_exams_count 1 kalıyor; canlı testte ölçüldü. Silinen satırların durumlarına göre iki sayacın da güncellenmesi gerekiyor. `test_completed_assignment_removal_updates_both_counters` bilinen hata olarak expectedFailure işaretlidir; SQL düzelince bu işaret kaldırılmalı.
2. `delete_exam` yalnızca sınavı siliyor; CASCADE ile silinen atamaların aday sayaçları güncellenmiyor. Aynı sayaç tutarlılığı bu akışta da korunmalı.
3. `assign_exam_to_applicant` ve şemada aynı sınav/adaya yinelenen atama engeli yok. Aynı atamanın iki kez yapılmasına izin verilip verilmeyeceği netleştirilmeli; tek atama isteniyorsa manuel SQL/unique kısıtı gerekir.
4. `get_exam_by_id` henüz questions döndürmüyor. Bu sorguya sıralı JSONB soru listesi (id, question_text, options, correct_option_index, points, sort_order) eklendikten sonra backend'e yalnız yetkili detay yanıtı eklenmeli. `ExamResponse` global olarak doğru cevapları içerecek şekilde genişletilmemeli; aday solve yanıtı bu modeli de kullanıyor. Ayrı admin/evaluator detay modeli kullanılmalı.
5. Sınav oluşturma/soru güncelleme servisleri birden fazla SQL çağrısını henüz tek transaction içinde yapmıyor; sonraki backend sağlamlaştırma adımı budur.

Tolga'nın frontend CV yükleme/indirme/OCR arayüzü, mülakat durum butonları, mutation hata geri bildirimi ve ortak browser testleri hâlâ bekliyor. Jitsi/LiveKit kararı henüz verilmediği için video servis hesabı veya token endpoint'i oluşturulmadı.

### Verification and handoff - 8 December 2026

#### Follow-up: database password corrected, integration checks passed

- The user corrected the local password in ignored `backend/.env`. PostgreSQL authentication now succeeds against `nexa_db`; the authentication blocker described below is resolved.
- Added `backend/requirements-dev.txt` with HTTPX and `backend/tests/test_database_flows.py`. Install test dependencies with `python -m pip install -r requirements-dev.txt`. From `backend`, set `$env:NEXA_TEST_DB='1'` and run `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`.
- All 10 tests passed (5 core checks and 5 real-PostgreSQL integration scenarios). HTTP requests run in-process through the actual FastAPI application using ASGITransport; they are not browser tests. Each database scenario rolls back its fixtures, and OCR files use a temporary directory that is cleaned up. No permanent test accounts were seeded.
- Verified registration/duplicate-email rejection, login, profile/password changes, old-password rejection, user listing/filtering/details/update/deactivation/deletion, unauthenticated and forbidden requests, missing-user handling, and self-deletion protection.
- Verified criteria create/list/details/update/delete, evaluator submission, invalid-score rejection, 80/90 scores producing an overall score of 85, and historical evaluations retaining their title after criterion deletion.
- PostgreSQL successfully prepared all 19 owned queries. Acceptance trigger created one candidate account and did not duplicate it when the accepted status was assigned again.
- Verified real PDF rendering and fallback text extraction, parsed JSONB persistence, latest OCR retrieval across two uploads, unsupported file rejection, and missing-result 404. The OCR runtime call is explicitly directed to the real local fallback extractor in these tests; SGLang/Transformers model OCR accuracy is still untested. Location extraction is not currently implemented by CVParser, so the existing address is retained.
- Actual application lifespan startup/shutdown, database-connected `/health`, OpenAPI generation, and `pip check` passed. There is a non-failing Starlette deprecation warning for the existing 422 constant.
- Remaining: Tolga's 25 named SQL queries and frontend end-to-end testing. Applicant records in these backend tests are rollback-only fixtures, not implementations of Tolga's SQL. Initial persistent demo accounts and real-model OCR validation remain separate setup/verification tasks.

- Core implementation was pushed to `main` in commit `85eb292`.
- Python 3.10.11 and `backend/.venv` are available and working. The earlier missing-Python report was caused by sandbox access; no environment recreation is needed. Dependency checks and compilation of changed backend modules passed.
- JSONB connection codec is configured; OCR dictionaries and exam question lists are passed as native Python values. Admin-only `GET /api/v1/users/{user_id}` is implemented with 404 handling.
- Added `backend/tests/test_core_contracts.py`. From `backend`, run `.\\.venv\\Scripts\\python.exe -m unittest discover -s tests -v`. All 5 tests passed: query loading (19 named queries), JSONB conversion, password/JWT behavior, role/404 behavior, and rejection of excessive evaluation scores. These checks do not execute SQL against PostgreSQL or exercise HTTP requests.
- Live PostgreSQL connection was attempted with the backend settings. The server responded, but rejected authentication for `postgres`. Yakup must set `POSTGRES_PASSWORD` in the ignored `backend/.env` file to the actual local PostgreSQL password, then restart the backend. Do not commit credentials.
- Real SQL execution, initial accounts, auth/profile/user management, criteria/evaluation scoring, and OCR upload/result tests remain pending until database authentication works. OCR extraction using a real model also needs its configured runtime; fallback PDF text extraction alone does not verify model OCR.
- After database authentication is fixed, Yakup can test auth/criteria independently. Candidate-dependent evaluation/OCR tests need an existing applicant fixture or Tolga's applicant creation query. Keep manually authored SQL under its assigned owner's control.
- Tolga's remaining SQL totals 25 queries: applicants (9), tests (13), interviews (3), listed below. Use current service parameter order and response schemas, not the old SERIAL/English-enum examples in `database/SQL_QUERIES_GUIDE.md`.
- Frontend already contains remote API support. Tolga should verify the actual activation settings and complete remaining flows, including error handling and data refresh, rather than assume all integration is still absent. Final end-to-end tests for all three roles follow once his queries are ready and database authentication works.

### Yakup Karatas - completed SQL work

- `database/schema/01_init_schema.sql`: UUID schema, enums, tables, trigger, and indexes.
- `database/queries/auth.sql`: 8 authentication and user-management queries.
- `database/queries/ocr.sql`: 4 OCR ingestion and result-retrieval queries.
- `database/queries/evaluations.sql`: 7 criteria, evaluation, and overall-score queries.

### Tolga Seymen - remaining SQL and integration work

1. `database/queries/applicants.sql`
   - `list_applicants`, `get_applicant_by_id`, `get_applicant_by_email`, `insert_applicant`, `update_applicant`, `delete_applicant`, `update_applicant_status`, `update_pre_interview_notes`, `approve_applicant_kvkk`.
2. `database/queries/tests.sql`
   - `list_exams`, `insert_exam`, `insert_question`, `get_exam_by_id`, `update_exam`, `replace_exam_questions`, `delete_exam`, `assign_exam_to_applicant`, `list_exam_assignments`, `unassign_exam_from_applicant`, `list_applicant_assignments`, `get_exam_with_questions`, `submit_exam_score`.
3. `database/queries/interviews.sql`
   - `list_interviews`, `insert_interview`, `update_interview_status`.
4. Connect frontend mock-data flows to the FastAPI endpoints using `BACKEND_API_URL=http://localhost:8000`.

Frontend never runs SQL directly. It calls FastAPI endpoints; the backend executes the named raw SQL query via `sql_registry`.

### Shared integration check

- Every `-- name: ...` tag must exactly match the corresponding `sql_registry.get(...)` name.
- Test the core `ADMIN`, `TEKNIK_SORUMLU`, and `ADAY` flows against PostgreSQL and then through the frontend.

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



---

## 📌 Oturum 2: Frontend Rol Mimarisi, Route Groups, BFF Proxy & Backend/DB Yol Haritası
- **Tarih:** 2 Kasım 2026
- **Geliştiriciler:** Tolga Seymen (Frontend, Mimari & UI/UX) & Senior Developer AI Assistant
- **Odak Noktası:** Proje teknik şartnamesinin eksiksiz frontend uygulaması, 3 temel rol (`ADMIN`, `TEKNIK_SORUMLU`, `ADAY`), Route Groups mimarisi, Next.js 16 `src/proxy.ts` BFF güvenlik katmanı, CrudList bileşeni, profil yönetimi ve Yakup Karataş için kapsamlı Database & Backend görev kılavuzu.

---

### 🎯 1. FRONTEND TARAFINDA YAPILAN TÜM İŞLER VE MİMARİ KARARLAR

#### A. Proje Teknik Şartnamesi ve 3 Rolün Yapılandırılması
Proje iş kuralları ve rol hiyerarşisi tam olarak kuruldu:
1. **ADMIN (Sistem Yöneticisi / İK Direktörü):**
   - Sisteme yeni aday kaydı ekler (`/candidate/new`): İsim, Soyisim, E-posta, Telefon, Adres, Pozisyon vb.
   - Ön görüşme notları girer ve günceller (`/candidate/read/[id]`).
   - Aday kabul/red durumunu yönetir; kabul edilen adayları otomatik olarak kullanıcılar (`/users`) listesine aktarır.
   - Karakter Analizi, Teknik ve İngilizce test sınavları oluşturur (`/exams/new`) ve adaylara sınav atar (`/exams`).
   - Değerlendirme kriterleri ve puan ağırlıkları belirler (`/evaluation`).
   - Online görüşme / mülakat takvimi planlar (`/meetings`).
2. **TEKNIK_SORUMLU (Kıdemli Yazılım & AI Mimarı):**
   - Teknik aşamadaki adayları inceler (`/tech-candidate`).
   - Aday için teknik kriterler belirler, puan verir ve değerlendirme yorumu yazar (`/tech-evaluation`).
   - Teknik sınavları ve adayların sınav başarı oranlarını takip eder (`/tech-exams`).
   - Online teknik mülakat toplantılarına katılır (`/tech-meetings`).
3. **ADAY (İş Adayı):**
   - Başvuru sürecini aşama aşama takip eder (`/my-status`): Yeni Başvuru ➔ Ön Görüşme ➔ Sınav ➔ Mülakat ➔ Kabul/Red.
   - Kendisine atanan testleri süre sayacı ile çözer ve anlık puanını alır (`/my-exams/[id]/solve`).
   - Planlanan online görüşme toplantı linklerini görür ve katılır (`/my-meetings`).
   - KVKK Aydınlatma Metnini inceler ve zaman damgalı dijital onay verir (`/kvkk`).

#### B. Route Groups Standardı (`src/app/`)
URL yapısında gereksiz klasör isimlerinin görünmemesi ve her rolün kendi özel layout'una sahip olması için Next.js 16 Route Group parantez standardı uygulandı:
- `src/app/(admin)/`: Sadece Admin'in eriştiği sayfalar ve `role="ADMIN"` layout'u.
- `src/app/(supervisor)/`: Sadece Teknik Sorumlu'nun eriştiği sayfalar ve `role="TEKNIK_SORUMLU"` layout'u.
- `src/app/(candidate)/`: Sadece Aday'ın eriştiği sayfalar ve `role="ADAY"` layout'u.
- `src/app/profile/`: Tüm rollerin ortak erişebildiği "Profilim & Hesap Ayarları" sayfası.
- `src/app/page.tsx`: Nexa kurumsal giriş ekranı (`LoginForm.tsx`).

#### C. Backend-for-Frontend (BFF) & Güvenlik Proxy'si: `src/proxy.ts`
- Next.js 16 App Router standardı olan `src/proxy.ts` oluşturuldu (`export function proxy`).
- Tarayıcıdan gelen `/api/*` isteklerini yakalayarak backend servisine (`http://localhost:8080` veya `.env` üzerinden) şeffaf bir şekilde rewrite (proxy) eder.
- Çerezdeki oturum token'ını `Authorization: Bearer <token>` başlığına dönüştürür.
- Rol güvenlik koruması: `user_role` çerezini kontrol ederek yetkisiz sayfa geçişlerinde kullanıcıyı otomatik olarak kendi rol paneline yönlendirir.

#### D. Dinamik Layout & Navigasyon (`ClientLayout.tsx`, `Sidebar.tsx`, `HeaderProfile.tsx`)
- `Sidebar.tsx`: Aktif role göre dinamik menü oluşturur. Bekleyen aday sayısı, çözülmemiş sınav sayısı ve mülakat sayısı için canlı rozetler (`badge`) gösterir. Katlanabilir (collapsed) yapıdadır.
- `HeaderProfile.tsx`: Giriş yapan kullanıcının adını, e-postasını ve rol rozetini gösterir. Profil avatarına tıklandığında açılan menüden `/profile` sayfasına gidilir veya güvenli çıkış yapılır.
- `HeaderLogo.tsx`: Nexa vektörel amblemi ve tipografisi responsive ve bozulmayan CSS boyutlarıyla sabitlendi.

#### E. Gelişmiş Veri Listeleme Motoru: `CrudList.tsx`
- Tüm listeleme ekranları için tip güvenli, jenerik tablo bileşeni:
  - Kolon bazlı anlık arama ve çoklu filtreleme (metin, dropdown, sayı).
  - Kolon başlıklarına tıklayarak artan/azalan sıralama (Sorting).
  - Sayfalama (Pagination: 10, 25, 50 kayıt seçimi).
  - Listelenen veriyi tek tıkla CSV dosyası olarak dışa aktarma (CSV Export).

#### F. Kimlik Doğrulama & Profil Yönetimi
- **Rol Bazlı Giriş Formu (`LoginForm.tsx`):** Kullanıcı adı veya e-posta girildiğinde sistem rolü otomatik tanır:
  - `tolga@nexa.com` veya `admin` ➔ `/admin-dashboard`
  - `yakup@nexa.com` veya `teknik` ➔ `/supervisor-dashboard`
  - `zeynep.kaya@example.com` veya `aday` ➔ `/my-status`
- **Profilim Sayfası (`/profile`):** Ad Soyad, E-posta, Telefon, Unvan, Departman, İkametgah Adresi ve Biyografi güncelleme, şifre değiştirme ve rol yetkilerini inceleme. Güncellemeler `currentUser` ve aday havuzunda eş zamanlı güncellenir.
- **Tip Kontrolü:** `npx tsc --noEmit` ile projedeki tüm TypeScript türleri 0 hata ile doğrulanmıştır.

---

### 🛠️ 2. YAKUP KARATAŞ İÇİN DATABASE & BACKEND GÖREV KILAVUZU

Yakup'un veritabanında (PostgreSQL) ve backend tarafında (FastAPI / Raw SQL) hayata geçirmesi gereken şema, sorgular ve API uç noktaları aşağıda detaylandırılmıştır:

#### A. Veritabanı Şeması (PostgreSQL DDL — `database/schema/01_init_schema.sql`)

Yakup'un `01_init_schema.sql` içerisine tanımlaması gereken ENUM tipleri ve tablolar:

```sql
-- ============================================================================
-- 1. ENUM TİPLERİ
-- ============================================================================
CREATE TYPE user_role AS ENUM ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY');

CREATE TYPE applicant_status AS ENUM (
    'YENI_BASVURU', 
    'ON_GORUSME', 
    'SINAV_ASAMASINDA', 
    'MULAKAT_ASAMASINDA', 
    'KABUL_EDILDI', 
    'REDDEDILDI'
);

CREATE TYPE exam_type AS ENUM ('KARAKTER', 'TEKNIK', 'INGILIZCE');

CREATE TYPE exam_assignment_status AS ENUM ('BEKLIYOR', 'DEVAM_EDIYOR', 'TAMAMLANDI');

CREATE TYPE interview_status AS ENUM ('PLANLANDI', 'TAMAMLANDI', 'IPTAL');

CREATE TYPE criteria_category AS ENUM ('TEKNIK', 'GENEL', 'ILETISIM');

-- ============================================================================
-- 2. KULLANICILAR TABLOSU (users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'ADAY',
    title VARCHAR(150),
    phone VARCHAR(30),
    avatar_url TEXT,
    address TEXT,
    department VARCHAR(100),
    bio TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. ADAYLAR TABLOSU (applicants)
-- ============================================================================
CREATE TABLE IF NOT EXISTS applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(30) NOT NULL,
    address TEXT,
    applied_position VARCHAR(150) NOT NULL,
    status applicant_status NOT NULL DEFAULT 'YENI_BASVURU',
    pre_interview_notes TEXT,
    overall_score NUMERIC(5, 2) DEFAULT 0.00,
    kvkk_approved BOOLEAN NOT NULL DEFAULT FALSE,
    kvkk_approved_at TIMESTAMP WITH TIME ZONE,
    assigned_exams_count INT DEFAULT 0,
    completed_exams_count INT DEFAULT 0,
    cv_file_path TEXT,
    ocr_raw_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. DEĞERLENDİRME KRİTERLERİ (evaluation_criteria)
-- ============================================================================
CREATE TABLE IF NOT EXISTS evaluation_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    category criteria_category NOT NULL DEFAULT 'TEKNIK',
    max_score INT NOT NULL DEFAULT 100,
    description TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 5. ADAY DEĞERLENDİRMELERİ & YORUMLAR (evaluations)
-- ============================================================================
CREATE TABLE IF NOT EXISTS evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    criteria_id UUID REFERENCES evaluation_criteria(id) ON DELETE SET NULL,
    criteria_title VARCHAR(150) NOT NULL,
    score INT NOT NULL CHECK (score >= 0),
    max_score INT NOT NULL DEFAULT 100,
    evaluator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    evaluator_name VARCHAR(150) NOT NULL,
    evaluator_role user_role NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 6. SINAVLAR VE TESTLER (exams & exam_questions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    type exam_type NOT NULL,
    description TEXT,
    duration_minutes INT NOT NULL DEFAULT 30,
    question_count INT NOT NULL DEFAULT 0,
    passing_score INT NOT NULL DEFAULT 60,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL, -- Örn: ["Option A", "Option B", "Option C", "Option D"]
    correct_option_index INT NOT NULL CHECK (correct_option_index >= 0),
    points INT NOT NULL DEFAULT 10,
    sort_order INT DEFAULT 0
);

-- ============================================================================
-- 7. ADAY - SINAV ATAMALARI (exam_assignments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS exam_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    status exam_assignment_status NOT NULL DEFAULT 'BEKLIYOR',
    score NUMERIC(5, 2),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- ============================================================================
-- 8. ONLİNE MÜLAKATLAR & GÖRÜŞMELER (interviews)
-- ============================================================================
CREATE TABLE IF NOT EXISTS interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    interviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    interviewer_name VARCHAR(150) NOT NULL,
    interviewer_role user_role NOT NULL,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    meeting_link TEXT NOT NULL,
    status interview_status NOT NULL DEFAULT 'PLANLANDI',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 9. İŞ KURALI TRİGGER'I: KABUL EDİLEN ADAYIN OTOMATİK KULLANICI OLMASI
-- ============================================================================
CREATE OR REPLACE FUNCTION trg_applicant_accepted_to_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Eğer aday KABUL_EDILDI durumuna geçtiyse ve users tablosunda yoksa otomatik ekle
    IF NEW.status = 'KABUL_EDILDI' AND (OLD.status IS NULL OR OLD.status != 'KABUL_EDILDI') THEN
        IF NOT EXISTS (SELECT 1 FROM users WHERE email = NEW.email) THEN
            INSERT INTO users (name, email, password_hash, role, title, phone, address, department, bio)
            VALUES (
                NEW.first_name || ' ' || NEW.last_name,
                NEW.email,
                -- Geçici varsayılan hashli şifre (örn: Nexa2026!)
                '$2b$12$eX8aKx9Kz9K9K9K9K9K9K.eX8aKx9Kz9K9K9K9K9K9K9K9K9K9K9K',
                'ADAY',
                'Kabul Edilen Aday (' || NEW.applied_position || ')',
                NEW.phone,
                NEW.address,
                'Aday Havuzu',
                NEW.applied_position || ' pozisyonu için kabul edildi.'
            );
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_applicant_accepted ON applicants;
CREATE TRIGGER trigger_applicant_accepted
AFTER UPDATE OF status OR INSERT ON applicants
FOR EACH ROW EXECUTE FUNCTION trg_applicant_accepted_to_user();
```

---

#### B. Yakup'un Yazacağı Raw SQL Dosyaları (`database/queries/`)

1. **`database/queries/auth.sql`:**
   - `-- name: get_user_by_email`: E-posta veya kullanıcı adı ile kullanıcıyı, şifre hash'ini ve rolünü getirme.
   - `-- name: update_user_profile`: Kullanıcı ad, telefon, unvan, adres, biyografi bilgilerini güncelleme.
   - `-- name: update_user_password`: `password_hash` alanını güncelleme.
   - `-- name: list_users`: Kullanıcıları rol filtresiyle getirme (Admin, Teknik, Kabul Edilen Aday).

2. **`database/queries/applicants.sql`:**
   - `-- name: list_applicants`: Arama metni, statü filtresi, pozisyon filtresi, limit/offset sayfalama ile adayları getirme.
   - `-- name: insert_applicant`: Admin tarafından yeni aday ekleme.
   - `-- name: get_applicant_by_id`: Aday detayları, değerlendirme puan ortalaması ve sınav sayılarını getirme.
   - `-- name: update_applicant_status`: Statü (`applicant_status`) güncelleme.
   - `-- name: update_pre_interview_notes`: Ön görüşme notlarını kaydetme.
   - `-- name: approve_applicant_kvkk`: Adayın `kvkk_approved = TRUE` ve `kvkk_approved_at = NOW()` güncellemesi.

3. **`database/queries/evaluations.sql`:**
   - `-- name: list_criteria`: Tanımlı değerlendirme kriterlerini listeleme.
   - `-- name: insert_criteria`: Admin ve Teknik Sorumlu tarafından yeni değerlendirme başlığı ekleme.
   - `-- name: insert_evaluation`: Adaya puan ve yorum ekleme.
   - `-- name: calculate_applicant_overall_score`: Eklenen puanların ortalamasını alıp `applicants.overall_score` sütununa yazma.

4. **`database/queries/tests.sql`:**
   - `-- name: list_exams`: Sınavları listeleme.
   - `-- name: insert_exam`: Yeni sınav oluşturma.
   - `-- name: insert_question`: Sınava soru ekleme.
   - `-- name: assign_exam_to_applicant`: `exam_assignments` tablosuna kayıt atma.
   - `-- name: list_applicant_assignments`: Bir adaya ait sınavları getirme.
   - `-- name: get_exam_with_questions`: Aday sınavı çözerken soruları getirme (`correct_option_index` olmadan veya backend'de gizlenerek).
   - `-- name: submit_exam_score`: Sınavı tamamlama (`TAMAMLANDI`), puanı ve `completed_at` alanını kaydetme.

5. **`database/queries/interviews.sql`:**
   - `-- name: list_interviews`: Mülakatları tarih sırasına göre listeleme.
   - `-- name: insert_interview`: Toplantı tarihi, saati, mülakatçı ve Google Meet linki ile mülakat planlama.
   - `-- name: update_interview_status`: Mülakat durumunu (`TAMAMLANDI`, `IPTAL`) güncelleme.

---

#### C. Yakup'un FastAPI Backend Tarafında Hazırlayacağı REST API Endpoint'leri

Frontend ile tam uyumlu çalışacak standart uç noktalar:

| Modül | Metot | Endpoint | Rol Kısıtı | Açıklama |
| :--- | :---: | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | Herkes | Giriş yapma, JWT token ve rol bilgisi dönme |
| **Auth** | `GET` | `/api/v1/auth/me` | Giriş Yapmış | Mevcut kullanıcının profil detaylarını getirme |
| **Auth** | `PUT` | `/api/v1/auth/profile` | Giriş Yapmış | Profil bilgilerini güncelleme |
| **Auth** | `PUT` | `/api/v1/auth/password` | Giriş Yapmış | Şifre değiştirme |
| **Kullanıcılar** | `GET` | `/api/v1/users` | Admin | Sistemdeki tüm kullanıcıları listeleme |
| **Adaylar** | `GET` | `/api/v1/applicants` | Admin, Teknik | Aday listesi (filtre, sıralama, pagination) |
| **Adaylar** | `POST` | `/api/v1/applicants` | Admin | Yeni aday ekleme |
| **Adaylar** | `GET` | `/api/v1/applicants/{id}` | Admin, Teknik | Aday detayları ve değerlendirmeleri |
| **Adaylar** | `PATCH`| `/api/v1/applicants/{id}/status` | Admin | Statü güncelleme (Kabul / Red) |
| **Adaylar** | `PATCH`| `/api/v1/applicants/{id}/notes` | Admin | Ön görüşme notlarını kaydetme |
| **Adaylar** | `POST` | `/api/v1/applicants/{id}/kvkk` | Aday | Adayın KVKK onayını kaydetme |
| **Değerlendirme**| `GET` | `/api/v1/evaluations/criteria` | Admin, Teknik | Değerlendirme kriterlerini listeleme |
| **Değerlendirme**| `POST`| `/api/v1/evaluations/criteria` | Admin, Teknik | Yeni kriter başlığı ekleme |
| **Değerlendirme**| `POST`| `/api/v1/evaluations` | Admin, Teknik | Adaya puan ve yorum verme |
| **Sınavlar** | `GET` | `/api/v1/exams` | Admin, Teknik | Sınavları listeleme |
| **Sınavlar** | `POST` | `/api/v1/exams` | Admin | Yeni test/sınav ve soruları oluşturma |
| **Sınavlar** | `POST` | `/api/v1/exams/assign` | Admin | Adaya sınav atama |
| **Aday Sınav** | `GET` | `/api/v1/my-exams` | Aday | Adaya atanan sınavları getirme |
| **Aday Sınav** | `GET` | `/api/v1/my-exams/{id}/solve` | Aday | Sınav sorularını getirme |
| **Aday Sınav** | `POST` | `/api/v1/my-exams/{id}/submit`| Aday | Cevapları gönderme ve puanlama |
| **Mülakatlar** | `GET` | `/api/v1/interviews` | Herkes (Rol filtreli)| Mülakat takvimini listeleme |
| **Mülakatlar** | `POST` | `/api/v1/interviews` | Admin, Teknik | Yeni online görüşme planlama |
| **Mülakatlar** | `PATCH`| `/api/v1/interviews/{id}/status`| Admin, Teknik | Mülakat durumunu güncelleme |

---

#### D. Yakup İçin Entegrasyon Notları (Önemli İpuçları)
1. **Raw SQL İlkesi:** Proje kuralı gereği hiçbir ORM kullanılmayacak; sorgular `database/queries/*.sql` dosyalarında hazırlanıp `backend/app/db/sql_loader.py` üzerinden çağrılacaktır.
2. **BFF Proxy Uyumluluğu:** Frontend'deki `src/proxy.ts` tüm `/api/*` isteklerini backend'e iletmektedir. Çerezdeki token `Authorization: Bearer <token>` olarak gelir; FastAPI `Depends(get_current_user)` ile doğrulanmalıdır.
3. **CORS:** FastAPI tarafında `allow_origins=["http://localhost:3000"]`, `allow_credentials=True` ayarlanmalıdır.
4. **Şifreleme:** Passlib `bcrypt` kullanılmalıdır.
5. **JSON Formatı:** Yanıtlar frontend TypeScript türleriyle (`src/types/index.ts`) uyumlu camelCase veya net snake_case anahtarlarla dönmelidir.


---

## 📌 Oturum 3: Next.js Güvenlik Yükseltmesi, Arayüz Tasarım Uyumu, Merkezi Renk Paleti, Dynamic Routes Standardı & Backend/DB Güncel Kontrolü
- **Tarih:** 25 Kasım 2026
- **Geliştiriciler:** Tolga Seymen (Frontend & Mimari) & Senior Developer AI Assistant
- **Odak Noktası:** Next.js `16.4.6` güvenlik güncellemesi, tüm sayfaların arayüz tasarım görselleriyle birebir uyumlu hale getirilmesi, Tailwind CSS v4 `@theme` merkezi renk paleti, `/[kaynak]/[id]` RESTful rota standardı ve Yakup Karataş'ın 8 Kasım backend commit'i sonrası kalan DB/API görevlerinin netleştirilmesi.

---

### 🎯 1. TOLGA'NIN FRONTEND TARAFINDA YAPTIĞI GELİŞTİRMELER

1. **Next.js Güvenlik Güncellemesi (`16.4.3` → `16.4.6`):**
   - `next upgrade --agent=security` güvenlik uyarısı doğrultusunda `next` ve `eslint-config-next` paketleri **`16.4.6`** sürümüne yükseltildi.
   - `next.config.ts` içine `experimental.agentUpgrade: "security"` ayarı eklendi.

2. **Arayüz Tasarımlarına Tam Uyum:**
   - **Aday Yönetimi (`/candidate`, `/tech-candidate`):** Fazladan bulunan `Puan` / `Teknik Skor` sütunu kaldırıldı; `Eklenme Tarihi`, `İsim`, `Soyisim`, `Email`, `Telefon`, `Form Durumu` sütunları ile Admin tarafında `Form Gönder` + `Görüntüle`, Teknik Sorumlu tarafında `Görüntüle` aksiyonları uygulandı.
   - **Aday Ekle (`/candidate/new`) & Aday Detayları (`/candidate/[id]`):** Açık gri form kartı, 5 klasör sekmeli detay yapısı (`Genel Bilgiler`, `Sınavlar`, `Değerlendirmeler`, `Toplantılar`, `Yorumlar`), `Fotoğraf` alanı, satır içi `Düzenle`/`Sil`, `CV İndir` ve `Form Görüntüle` butonları eklendi.
   - **Çift Kutulu Adaya Sınav Atama Ekranı (`/exams/[id]`):** Üstte sol/sağ aramalı aday transfer kutuları (`Kişiye Sınav Ata` ⇄ `Atamayı Kaldır`), altta `Sınav Detayları` (`Düzenle`, `Dışa Aktar`, `Sil`) ve aynı sayfa içinde soru/seçenek ekleme-silme düzenleme modu geliştirildi.
   - **Ana Sayfa Panelleri & Sidebar:** Admin, Teknik Sorumlu ve Aday ana sayfaları tasarımdaki sade beyaz arka plan + açık gri modül kartlarına (`Yönet` / `İncele`) geçirildi; Sidebar'daki gereksiz sayı rozetleri (`badge`) kaldırıldı.

3. **Merkezi Renk Paleti (`globals.css`) & Buton/Tablo Tutarlılığı:**
   - Tailwind CSS v4 resmi `@theme` dokümantasyonuna uygun olarak tüm arayüz ve buton renkleri `frontend/src/app/globals.css` içine yüksek kontrastlı Nexa renk tonlarıyla tanımlandı (`--color-ui-export: #0d76b6`, `--color-ui-add: #047857`, `--color-ui-primary: #0d428c`, `--color-ui-danger: #dc2626`).
   - Tüm sayfalardaki `Dışa Aktar` butonları ortak `Button` bileşeninde (standart ikon + aynı renk/boyut) tek tipleştirildi.
   - Toplantılar ve diğer sayfalarda oluşan çift "Dışa Aktar" butonu (`CrudList` `hideExportBar = true`) ve anlık filtreleme nedeniyle gereksiz olan "Filtre Uygula" butonu kaldırıldı.

4. **Next.js 16 Resmi Dynamic Routes Standardına (`/[kaynak]/[id]`) Tam Geçiş:**
   - Gereksiz `/read/` ara klasörleri kaldırılarak tüm sistem RESTful kaynak yapısına çekildi:
     - `/candidate/[id]` & `/tech-candidate/[id]`
     - `/users/[id]` (Seçilen kullanıcının kendi detayını görme, rol/bilgi düzenleme ve silme sayfası — artık `/profile` yerine kendi detayına gidiyor)
     - `/exams/[id]`
     - `/evaluation/[id]` & `/tech-evaluation/[id]` (Modal yerine tam sayfa detay, 1-5 ölçek önizlemesi ve düzenleme/silme)
   - Tüm dinamik sayfalarda Next.js 16 `cacheComponents: true` uyumluluğu için `use(params)` + `<Suspense>` sınırı uygulandı; `npx tsc --noEmit` **0 hata** ile doğrulandı.

---

### 🛠️ 2. YAKUP KARATAŞ'IN MEVCUT DURUMU VE YAPMASI GEREKENLER (GÜNCEL KONTROL)

8 Kasım tarihli backend commit'i incelendi. Yakup'un `backend/app/schemas/`, `services/`, `api/v1/` ve `api/deps.py` (toplam 22 dosya) katmanlarını başarıyla yazdığı, özellikle `ApiModel` ile `snake_case` ↔ `camelCase` dönüşümünü ve RBAC güvenlik guard'larını (`get_current_admin`, `get_current_evaluator`) çok temiz kurduğu görüldü.

**Ancak sistemin uçtan uca ayağa kalkması ve yeni Frontend ekranlarıyla tam çalışması için Yakup'un tamamlaması gereken 5 kritik adım bulunmaktadır:**

1. **Veritabanı DDL Şemasının Doldurulması (`database/schema/01_init_schema.sql`):**
   - Dosya şu an hâlâ boş şablon durumundadır.
   - ⚠️ **Önemli:** Eski `database/SQL_QUERIES_GUIDE.md` dosyasındaki `SERIAL` ID ve İngilizce ENUM (`admin`, `hr`) yapısı, Yakup'un yeni yazdığı `schemas/*.py` dosyalarıyla **uyumsuzdur**.
   - Bu nedenle `01_init_schema.sql` içerisine **Oturum 2'de belirtilen UUID tabanlı ve Türkçe ENUM'lu (`ADMIN`, `TEKNIK_SORUMLU`, `ADAY`, `YENI_BASVURU` vb.)** şema + `trg_applicant_accepted_to_user` trigger'ı yazılmalıdır.

2. **Eksik Raw SQL Sorgularının Yazılması (`database/queries/*.sql`):**
   - Mevcut `.sql` dosyaları hâlâ boş ve `database/queries/evaluations.sql` dosyası hiç oluşturulmamış.
   - `backend/app/services/*.py` dosyalarının `sql_registry.get(...)` ile çağırdığı şu sorgular eksiksiz doldurulmalıdır (aksi halde `sql_loader.py` `KeyError` verir):
     - **`auth.sql`:** `create_user`, `get_user_by_email`, `get_user_by_id`, `update_user_profile`, `update_user_password`, `list_users`
     - **`applicants.sql`:** `list_applicants`, `get_applicant_by_id`, `get_applicant_by_email`, `insert_applicant`, `update_applicant_status`, `update_pre_interview_notes`, `approve_applicant_kvkk`
     - **`evaluations.sql` (Yeni Dosya):** `list_criteria`, `insert_criteria`, `insert_evaluation`, `calculate_applicant_overall_score`
     - **`tests.sql`:** `list_exams`, `insert_exam`, `insert_question`, `assign_exam_to_applicant`, `list_applicant_assignments`, `get_exam_with_questions`, `submit_exam_score`
     - **`interviews.sql`:** `list_interviews`, `insert_interview`, `update_interview_status`
     - **`ocr.sql`:** `update_applicant_cv_path`, `insert_ocr_result`, `update_applicant_from_ocr`, `get_ocr_by_applicant_id`

3. **`asyncpg` JSONB Codec Ayarı (`backend/app/db/session.py`):**
   - `test_service.py` soru eklerken `question.options` Python listesini doğrudan `asyncpg`'ye gönderiyor. `db/session.py` içindeki `create_pool` bağlantısına `init` callback'i ile `set_type_codec('jsonb', encoder=json.dumps, decoder=json.loads, schema='pg_catalog')` eklenmelidir.

4. **Yeni Frontend `[id]` Detay/Düzenle/Sil Ekranları İçin Ek API Uç Noktaları:**
   - Kullanıcı Detay (`/users/[id]`): `GET /api/v1/users/{id}`, `PUT /api/v1/users/{id}`, `DELETE /api/v1/users/{id}`
   - Aday Detay (`/candidate/[id]`): `PUT /api/v1/applicants/{id}`, `DELETE /api/v1/applicants/{id}`
   - Sınav Detay & Çift Kutulu Atama (`/exams/[id]`): `GET /api/v1/exams/{id}`, `PUT /api/v1/exams/{id}`, `DELETE /api/v1/exams/{id}`, `DELETE /api/v1/exams/{exam_id}/assign/{applicant_id}` (atamayı kaldır butonu için)
   - Değerlendirme Detay (`/evaluation/[id]`): `PUT /api/v1/evaluations/criteria/{id}`, `DELETE /api/v1/evaluations/criteria/{id}`

5. **Kurulum ve Canlı Test:**
   - PostgreSQL'de `nexa_db` veritabanının oluşturulup `python -m app.db.init_db` ile tabloların üretilmesi.
   - Örnek 3 başlangıç kullanıcısının (`ADMIN`, `TEKNIK_SORUMLU`, `ADAY`) seed olarak eklenip `http://localhost:8000/api/v1/docs` üzerinden test edilmesi.
   - Backend hazır olduğunda Tolga'nın `frontend/.env.local` içine `BACKEND_API_URL=http://localhost:8000` tanımlayarak `AuthContext.tsx` mock verilerini canlı `/api/v1/...` API'lerine bağlaması.


---

## 📌 Oturum 4: Tolga'nın 25 Raw SQL Sorgusunun Tamamlanması & Şema/Servis Hizalaması
- **Tarih:** 15 Aralık 2026
- **Geliştiriciler:** Tolga Seymen (Frontend & Arayüz-Tetiklemeli Raw SQL) & Senior Developer AI Assistant
- **Odak Noktası:** `applicants.sql`, `tests.sql` ve `interviews.sql` dosyalarındaki toplam 25 Raw SQL sorgusunun güncel UUID şeması ve FastAPI servis kontratlarına göre eksiksiz yazılması ve `sql_registry` ile doğrulanması.

---

### 🎯 1. Tamamlanan Raw SQL Dosyaları (Toplam 25 Sorgu — Sistemde 44 / 44 Hazır)

1. **`database/queries/applicants.sql` (9 Sorgu):**
   - `list_applicants`, `get_applicant_by_id`, `get_applicant_by_email`: Aday bilgileriyle birlikte `evaluations` tablosundaki kayıtları tek sorguda `jsonb_agg(jsonb_build_object(...))` ile döndürür (`COALESCE(..., '[]'::jsonb)` ile boş dizi garantisi, `ILIKE` + `LIMIT/OFFSET` filtreleme ve sayfalama).
   - `insert_applicant`, `update_applicant`, `delete_applicant`: `COALESCE` tabanlı kısmi güncelleme (`PATCH`), açık kolon listeli `RETURNING` sözleşmesi ve `ON DELETE CASCADE` uyumlu silme.
   - `update_applicant_status`, `update_pre_interview_notes`, `approve_applicant_kvkk`: Statü güncelleme (`KABUL_EDILDI` olduğunda `trigger_applicant_accepted` tetiklenir), ön görüşme notu ve zaman damgalı KVKK onayı.

2. **`database/queries/tests.sql` (13 Sorgu):**
   - Sınav CRUD: `list_exams`, `insert_exam`, `insert_question`, `get_exam_by_id`, `update_exam`, `delete_exam`.
   - `replace_exam_questions`: Tek bir PostgreSQL Writable CTE (`WITH deleted AS ..., inserted AS ... UPDATE exams ...`) ve `jsonb_array_elements($2::jsonb)` kullanarak eski soruları siler, yeni soruları ekler ve `exams.question_count` sütununu atomik olarak günceller.
   - Atama ve Sınav Çözme: `assign_exam_to_applicant`, `list_exam_assignments`, `unassign_exam_from_applicant` (`GREATEST(assigned_exams_count - 1, 0)` korumasıyla), `list_applicant_assignments`, `get_exam_with_questions` (iç içe `exam` + `questions` JSONB), `submit_exam_score` (`status <> 'TAMAMLANDI'` çift gönderim koruması ve `completed_exams_count` artırımı).

3. **`database/queries/interviews.sql` (3 Sorgu):**
   - `list_interviews` (`$1::uuid IS NULL` ile hem Admin/Teknik tüm liste hem Aday filtresi), `insert_interview`, `update_interview_status` (Writable CTE + `JOIN applicants` ile `applicant_name` ve `applicant_email` alanlarını döndürür).

---

### 📚 2. Sorgular Yazılırken Neler Baz Alındı? (Eski Kılavuz Dosyası Hakkında Önemli Not)

- **Eski Tarihli Dosya (`database/SQL_QUERIES_GUIDE.md` — 30 Ekim 2026):**
  - Bu dosya projenin ilk kurulum aşamasından kalmadır ve eski `SERIAL` (integer) ID, İngilizce ENUM (`admin`, `hr`, `applied`, `scheduled`) ve eski sorgu isimlerini (`get_all_applicants`, `assign_test`, `schedule_interview`, `get_tests_by_applicant` vb.) içerir.
  - Yakup'un 8 Aralık 2026'da tamamladığı güncel şema ve FastAPI servisleriyle uyumsuz olduğu için **baz alınmamıştır**.
- **Birebir Baz Alınan Güncel Kaynaklar:**
  1. **`database/schema/01_init_schema.sql`:** UUID Primary Key'ler, Türkçe ENUM tipleri (`user_role`, `applicant_status`, `exam_type`, `exam_assignment_status`, `interview_status`, `criteria_category`), `JSONB` sütunları (`options`, `parsed_data`), indeksler ve `trigger_applicant_accepted` trigger'ı.
  2. **`backend/app/services/applicant_service.py`, `test_service.py`, `interview_service.py`:** `sql_registry.get(...)` ile çağrılan tam sorgu isimleri ve `$1, $2, ...` parametre sıraları.
  3. **`backend/app/schemas/applicant.py`, `test.py`, `interview.py`:** `ApiModel` (camelCase dönüşümü) ve Pydantic yanıt modellerinin beklediği tam kolon isimleri (`evaluations`, `exam`, `questions`, `applicant_name`, `applicant_email`, `exam_title`, `exam_type`).
  4. **`backend/app/db/session.py`:** `asyncpg` JSONB codec ayarı ve `NULL` gelebilen parametrelerde açık tip dönüşümleri (`$1::text`, `$1::uuid`, `$2::applicant_status`).

---

### ✅ 3. Doğrulama & Sıradaki Adım
- `app.db.sql_loader.sql_registry` ile yapılan kontrolde **toplam 44 / 44 sorgunun** (Yakup: 19, Tolga: 25) eksiksiz yüklendiği doğrulandı.
- **Sıradaki Adım:** Tüm 44 sorguyu canlı PostgreSQL (`nexa_db`) üzerinde `NEXA_TEST_DB=1` ile test etmek, `frontend/.env.local` içinde `NEXT_PUBLIC_NEXA_API_MODE=remote` açarak `ADMIN`, `TEKNIK_SORUMLU` ve `ADAY` rollerini uçtan uca doğrulamak.


---

## 📌 Oturum 5: Frontend'in Mock Veriden Gerçek FastAPI + PostgreSQL Altyapısına Hazırlanması
- **Tarih:** 15 Aralık 2026
- **Geliştiriciler:** Tolga Seymen (Frontend & Entegrasyon) & Senior Developer AI Assistant
- **Odak Noktası:** Frontend katmanının `NEXT_PUBLIC_NEXA_API_MODE=remote` modunda gerçek FastAPI + PostgreSQL backend'iyle sıfır mock sızıntısı ve gerçek UUID sözleşmeleriyle sorunsuz çalışması için kapsamlı denetim ve düzeltmelerin yapılması.

---

### 🔧 1. Tespit Edilen Eksikler ve Yapılan Düzeltmeler

1. **API İstemcisi (`frontend/src/lib/api.ts`):**
   - FastAPI router'larında `@router.get("/")` / `@router.post("/")` olarak tanımlanan `/users/`, `/applicants/`, `/exams/`, `/evaluations/`, `/interviews/` uç noktalarına trailing slash (`/`) eklendi; BFF proxy üzerinden oluşabilecek `307 Temporary Redirect` sorunu giderildi.
   - FastAPI `422` Pydantic doğrulama hata dizileri (`detail: [...]`) okunabilir alan bazlı hata mesajlarına dönüştürüldü.
   - `toUser`, `toApplicant`, `toExam`, `toEvaluation`, `toAssignment`, `toCriteria`, `toInterview` dönüştürücüleriyle `null` gelebilen alanlar ve ISO tarih/saat biçimleri normalize edildi; `createEvaluation` dönüş tipi `EvaluationItem` olarak tiplendi.

2. **Oturum ve Veri Yönetimi (`frontend/src/context/AuthContext.tsx`):**
   - `remote` modda `users`, `applicants`, `exams`, `examAssignments`, `criteria`, `interviews` koleksiyonları artık mock `initial*` verileri yerine boş (`[]`) başlar ve güvenli `GUEST_USER` yedeği kullanılır.
   - Sayfa yenilendiğinde `token` çerezi varsa `api.me()` ile oturum otomatik geri yüklenir (geçersiz/süresi dolmuşsa çerezler temizlenir).
   - `sessionVersion` tetikleyicisi eklendi; böylece varsayılan rol zaten `ADMIN` olsa bile giriş sonrasında tüm veriler PostgreSQL'den kesin olarak çekilir.
   - Tüm mutasyonlar (`addApplicant`, `updateApplicant`, `deleteApplicant`, `updateApplicantStatus`, `addPreInterviewNotes`, `addEvaluation`, `addExam`, `updateExam`, `deleteExam`, `assignExamToApplicant`, `unassignExamFromApplicant`, `addCriteria`, `updateCriteria`, `deleteCriteria`, `scheduleInterview`, `approveKVKK`, `updateCurrentUser`, `updateUser`, `deleteUser`) artık `Date.now()` tabanlı sahte ID'ler yerine **backend'den dönen gerçek UUID'li kayıtlarla** state'i günceller.
   - Aday `KABUL_EDILDI` yapıldığında PostgreSQL `trigger_applicant_accepted` tetikleyicisinin oluşturduğu gerçek kullanıcı kaydı `api.listUsers()` ile senkronize edilir.
   - `logout()` çağrıldığında tüm remote state temizlenir.

3. **BFF Rota Koruması (`frontend/src/proxy.ts`):**
   - `NEXT_PUBLIC_NEXA_API_MODE=remote` aktifken `token` çerezi bulunmayan kullanıcıların korumalı sayfalara (`/admin-dashboard`, `/candidate`, `/users`, `/exams`, `/meetings`, `/evaluation`, `/supervisor-dashboard`, `/tech-*`, `/my-*`, `/kvkk`, `/profile`) doğrudan erişimi engellenip `/` giriş ekranına yönlendirildi.

4. **Giriş Formu & Aday Sınav Çözüm Ekranı (`LoginForm.tsx`, `my-exams/[id]/solve/page.tsx`):**
   - `LoginForm.tsx` içindeki yapay `400ms` gecikme kaldırıldı; mock hesap ipucu kartları yalnızca `mock` modda gösterilecek şekilde sınırlandı.
   - Aday sınav çözme ekranında (`my-exams/[id]/solve/page.tsx`) remote modda sorular yüklenirken sahte `sampleQuestions` gösterilmesi engellendi; yükleniyor, hata ve boş soru durumları eklendi.

5. **Yerel Canlı Ortam Yapılandırması (`frontend/.env.local` — `.gitignore` kapsamında):**
   - `NEXT_PUBLIC_NEXA_API_MODE=remote`, `NEXT_PUBLIC_BACKEND_URL=http://localhost:8000` ve `BACKEND_API_URL=http://localhost:8000` ile yerel canlı mod aktif edildi.

---

### ✅ 2. Doğrulama & Notlar
- `cd nexa/frontend && npx tsc --noEmit` → **0 hata** ile geçti.
- **Küçük Backend Notu (İsteğe Bağlı İyileştirme):** Admin tarafındaki sınav detay/düzenleme ekranı (`/exams/[id]`) mevcut soruları düzenlemek için `exam.questions` alanını bekliyor; backend'deki `GET /api/v1/exams/{id}` (`ExamResponse`) şu an yalnızca `questionCount` döndürüyor (aday sınav çözme ucu `/my-exams/{id}/solve` soruların tamamını ayrı döndürdüğü için sınav çözümü eksiksiz çalışıyor).

---

### 📋 3. Projede Geriye Kalan İşler & Görev Dağılımı (Güncel Yol Haritası)

Kod tabanı (44/44 Raw SQL, FastAPI servisleri, OCR modülü, testler ve Next.js remote entegrasyonu) baştan sona incelenerek projenin teslim ve demo sunumuna tam hazır olması için geriye kalan tüm adımlar aşağıda **Yakup**, **Tolga** ve **Ortak** olarak ayrılmıştır.

#### 🛠️ A. Yakup Karataş'ın Yapması Gerekenler (Backend, DB Testleri & AI OCR)
1. **Tolga'nın 25 Raw SQL Sorgusunu Canlı PostgreSQL Testlerine Dahil Etme (`backend/tests/test_database_flows.py`):**
   - Mevcut test dosyası şu an yalnızca Yakup'un 19 sorgusunu (`auth.sql`, `evaluations.sql`, `ocr.sql`) `conn.prepare()` ve HTTP testleriyle doğrulamaktadır.
   - `applicants.sql` (9), `tests.sql` (13) ve `interviews.sql` (3) için de `conn.prepare()` + uçtan uca API testlerinin (aday CRUD, sınav oluşturma/soru güncelleme/atama/aday sınav çözme ve puanlama, mülakat planlama/statü güncelleme) eklenip `NEXA_TEST_DB=1` ile tamamının yeşil geçmesi sağlanmalıdır.
2. **Başlangıç Verisi / Seed Script Oluşturma (`backend/app/db/seed_db.py`):**
   - `init_db.py` şu an yalnızca tabloları kuruyor; demo ve canlı test için varsayılan `ADMIN`, `TEKNIK_SORUMLU` ve `ADAY` kullanıcılarını + örnek değerlendirme kriterlerini tek komutla ekleyecek idempotent bir seed script (`python -m app.db.seed_db`) hazırlanmalıdır.
   - `trigger_applicant_accepted` ile otomatik oluşturulan kabul edilmiş aday kullanıcılarının giriş yapabilmesi için varsayılan/ilk şifre akışı netleştirilmelidir.
3. **Sınav Detayında Soru Listesi Dönülmesi (`GET /api/v1/exams/{id}`):**
   - `backend/app/schemas/test.py` (`ExamResponse`) ve `TestService.get_exam` şu an yalnızca `questionCount` dönmektedir. Admin'in `/exams/[id]` ekranında var olan bir sınavın sorularını görebilmesi ve düzenleyebilmesi için yalnızca `ADMIN`/`TEKNIK_SORUMLU` yetkisiyle `questions` dizisini dönen detay yanıtı eklenmelidir.
4. **CV İndirme Uç Noktası (`backend/app/api/v1/ocr.py`):**
   - Yükleme (`POST /api/v1/ocr/upload-cv/{applicant_id}`) ve OCR sonucu (`GET /api/v1/ocr/results/{applicant_id}`) hazır; aday detay ekranındaki "CV İndir" butonunun gerçek dosyayı indirebilmesi için `GET /api/v1/ocr/download-cv/{applicant_id}` (`FileResponse`) ucu eklenmelidir.
5. **AI Unlimited-OCR Gerçek PDF Doğrulaması & Eski Kılavuz Temizliği:**
   - OCR motorunun (`app/ocr/unlimited_ocr_engine.py`) canlı ortamda gerçek bir PDF CV ile uçtan uca test edilmesi.
   - İlk kurulumdan kalan ve güncel UUID/Türkçe ENUM şemasıyla uyumsuz olan `database/SQL_QUERIES_GUIDE.md` dosyasının güncel şemaya göre revize edilmesi veya üstüne "Arşiv / Eski Taslak" uyarısı eklenmesi.

#### 🎨 B. Tolga Seymen'in Yapması Gerekenler (Frontend & Canlı Bağlantılar)
1. **CV Yükleme, CV İndirme & AI OCR Sonuç Arayüzü (`frontend/src/lib/api.ts`, `candidate/[id]/page.tsx`):**
   - `api.ts` içine `uploadApplicantCv(id, file)` (`FormData`) ve `getApplicantOcrResult(id)` fonksiyonları eklenmeli; aday detay ekranında gerçek PDF yükleme, "CV İndir" bağlantısı ve OCR'dan çıkarılan beceri/deneyim/ham metin önizlemesi bağlanmalıdır.
2. **Mülakat Durumu Güncelleme & Çalışan Görüşme Linki (`meetings/page.tsx`, `tech-meetings/page.tsx`):**
   - Backend'de hazır olan `PATCH /api/v1/interviews/{id}/status` ucu `api.ts` + `AuthContext` üzerinden toplantı tablolarına bağlanarak mülakatların `PLANLANDI` → `TAMAMLANDI` / `IPTAL` yapılabilmesi sağlanmalıdır.
   - Sahte `https://meet.nexa.com/room/...` linki yerine demoda gerçekten açılabilen bir WebRTC linki (ör. `https://meet.jit.si/nexa-...`) veya toplantı planlama modalına özel link girişi alanı eklenmelidir.
3. **Remote Modda Hata / Yükleniyor Geri Bildirimleri:**
   - Şu an bazı mutasyon hataları yalnızca `console.error` ile loglanıyor; kritik formlarda (aday ekleme, sınav kaydetme, mülakat planlama) kullanıcıya toast/alert hata bildirimi ve veri yüklenirken kısa loading göstergesi eklenebilir.

#### 🤝 C. Ortak Yapılacaklar (Canlı Uçtan Uca Doğrulama & Demo Sunumu)
1. **Tam Yığın (Full-Stack) Canlı Test:** PostgreSQL (`nexa_db`) + FastAPI (`python run.py`) + Next.js (`npm run dev`, `NEXT_PUBLIC_NEXA_API_MODE=remote`) birlikte çalıştırılarak şu ana akışın uçtan uca doğrulanması:
   - `ADMIN` girişi → Aday ekleme → CV yükleme (OCR) → Ön görüşme notu → Sınav oluşturma & adaya atama → Online mülakat planlama.
   - `TEKNIK_SORUMLU` girişi → Değerlendirme kriteri ekleme → Adayı puanlama ve yorum yazma.
   - `ADAY` girişi → KVKK onaylama → Atanan sınavı çözme ve otomatik puanlama → Mülakat linkini görme.
   - `ADMIN` → Adayı `KABUL_EDILDI` yapma → PostgreSQL trigger'ının `users` tablosuna otomatik kullanıcı oluşturduğunu `Kullanıcılar` ekranında doğrulama → CSV dışa aktarma.
2. **Sunum & Jüri Hazırlığı:** ER diyagramı (`nexa_er_diagram.drawio.xml`), Raw SQL mimarisi (ORM'siz 44 sorgu, JSONB aggregation, Writable CTE, PostgreSQL Trigger) ve rol bazlı BFF proxy yapısının sunuma hazırlanması.

---

### 🎥 4. Online Toplantı Altyapısı Değerlendirmesi: Jitsi Meet (8x8 JaaS) vs. LiveKit (Karar Aşamasında)

*"Sistem üzerinden aday ile admin veya teknik sorumlu online görüşme yapabilecektir"* şartı için iki temel WebRTC seçeneği resmi dokümantasyonlar üzerinden karşılaştırılmıştır. Nihai seçim ekip içinde (Tolga & Yakup) birlikte verilecektir; mevcut `interviews.meeting_link` sütunu her iki seçenekle de ek şema değişikliği gerektirmeden uyumludur.

#### Karşılaştırma Tablosu

| Kriter | Jitsi Public (`meet.jit.si`) | 8x8 JaaS (`8x8.vc`) | LiveKit Cloud (`Build` Planı) |
| :--- | :--- | :--- | :--- |
| **Ücretsiz Plan** | Ücretsiz (95 dk toplantı sınırı) | Ayda **25 MAU** (cihaz bazlı sayılır), sonrası \$99/ay | **\$0/ay** — **5.000 dk/ay**, **100 eşzamanlı kullanıcı**, **50 GB** trafik |
| **3. Parti Giriş Zorunluluğu** | **Evet** — Moderatörün Google, GitHub veya Facebook ile giriş yapması gerekir | Hayır (Backend JWT ile oturum açılabilir) | **Hayır** — Tamamen FastAPI JWT oturumumuzla kontrol edilir |
| **Next.js 16 Entegrasyonu** | `@jitsi/react-sdk` (`<JitsiMeeting>`, iframe) | `@jitsi/react-sdk` (`<JaaSMeeting>`, iframe) | `@livekit/components-react` (`<LiveKitRoom>` + `<VideoConference>`, native React) |
| **Rol Bazlı Yetki (RBAC)** | Yok | JWT claim ile sınırlı | FastAPI'den `room_admin=True` (Admin/Teknik) ve standart katılım (Aday) |
| **Self-Host Seçeneği** | Açık kaynak (ağır kurulum) | Yok (SaaS) | Açık kaynak (Apache-2.0, aynı SDK) |

#### Seçenek A — Jitsi Meet / 8x8 JaaS
- **Nasıl Uygulanır?**
  - **Hızlı/Public yol:** `meet.jit.si` üzerinde benzersiz oda adı oluşturulur (`@jitsi/react-sdk` `<JitsiMeeting>` veya yeni sekme). Ancak moderatörün Google/GitHub/Facebook girişi yapması zorunludur.
  - **JWT'li JaaS yolu (`8x8.vc`):** Backend'de 8x8 JaaS RSA private key ile JWT üretilir, frontend'de `<JaaSMeeting appId="..." roomName="..." jwt="..." />` gömülür.
- **Artıları:** Hazır video konferans arayüzü, `meet.jit.si` ile sıfır backend kodu.
- **Eksileri:** Public sunucuda 3. parti hesap girişi zorunlu; JaaS ücretsiz planı 25 MAU (cihaz bazlı) ile sınırlı ve iframe tabanlı.

#### Seçenek B — LiveKit (`LiveKit Cloud` — Build Planı)
- **Nasıl Uygulanır?**
  - **Backend (FastAPI):** `livekit-api` paketi ve `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` değişkenleriyle `POST /api/v1/interviews/{interview_id}/token` ucu açılır (~15 satır Python). Mevcut `get_current_user` yetki kontrolüyle yalnızca ilgili aday ve yetkililer için oda JWT'si üretilir.
  - **Frontend (Next.js 16):** `@livekit/components-react`, `@livekit/components-styles`, `livekit-client` paketleriyle `/meetings/[id]/room` sayfasında iframe olmadan doğrudan Nexa arayüzü içinde kamera, mikrofon, ekran paylaşımı ve sohbet açılır.
- **Artıları:** 3. parti giriş istemez, yüksek ücretsiz limit (5.000 dk/ay), native React bileşeni, rol bazlı oda yetkisi, açık kaynak self-host esnekliği.
- **Eksileri:** Ücretsiz LiveKit Cloud hesabı açılması ve backend'e 1 token endpoint'i eklenmesi gerekir.


---

## 📌 Oturum 6: Tam Canlı Entegrasyon, Mock Temizliği, LiveKit Online Mülakat, Davet + Zorunlu KVKK, Sınav Cevap Analizi & Bağımsız Yorumlar
- **Tarih:** 17 Aralık 2026
- **Geliştiriciler:** Tolga Seymen (Frontend & Full-Stack Entegrasyon) & Senior Developer AI Assistant
- **Odak Noktası:** Frontend'in tüm mock verilerden tamamen arındırılıp %100 canlı FastAPI + PostgreSQL ile çalıştırılması, LiveKit görüntülü mülakat entegrasyonu, aday davet linki + zorunlu ilk giriş KVKK pop-up akışı, sınav doğru/yanlış cevap karşılaştırması, bağımsız yorumlar ve kurumsal UI/UX iyileştirmeleri.

---

### 🎯 1. Tamamlanan Geliştirmeler

1. **%100 Canlı Sistem & Mock Verilerin Tamamen Kaldırılması:**
   - `frontend/src/data/mockData.ts` silindi; `MOCK_ACCOUNTS`, `sampleQuestions`, `switchAccount`, `mock-token-*` ve `isRemoteApiEnabled` fallback dalları tamamen kaldırıldı.
   - **BFF Proxy `308 ↔ 307` Redirect & `401 Not authenticated` Düzeltmesi (`frontend/src/proxy.ts`, `frontend/src/lib/api.ts`):** Next.js `trailingSlash: false` ile FastAPI `@router.get("/")` arasındaki yönlendirme çakışması giderildi; koleksiyon kök yollarına (`/api/v1/users`, `/applicants`, `/exams`, `/evaluations`, `/interviews`) upstream rewrite sırasında `/` eklenerek `Authorization: Bearer` başlığının korunması sağlandı.
   - **Ortak Ağ (LAN) Geliştirme Erişimi (`frontend/next.config.ts`):** `allowedDevOrigins` ayarı eklenerek yerel ağ üzerinden çoklu cihazla canlı test yapılması sağlandı.

2. **Toast Bildirim Sistemi & Skeleton Loader'lar:**
   - `frontend/src/context/ToastContext.tsx`: Sağ üst köşede otomatik kapanan (`success`, `error`, `warning`, `info`) toast bildirim sistemi eklendi; tüm `AuthContext` API mutasyonları görünür bildirimlere bağlandı.
   - `frontend/src/components/ui/Skeleton.tsx` & `CrudList.tsx`: `Skeleton`, `TableSkeletonRows`, `DetailSkeleton`, `CardSkeleton` bileşenleri ve `AuthContext.isHydrating` durumuyla tüm tablo ve detay sayfalarına yükleme iskeletleri eklendi.

3. **LiveKit Online Mülakat Altyapısı & Toplantı Detayları:**
   - **Backend (`config.py`, `schemas/interview.py`, `api/v1/interviews.py`, `.env.example`):** `pyjwt` ile `POST /api/v1/interviews/{interview_id}/token` ucu eklendi. `ADMIN` ve `TEKNIK_SORUMLU` odaya moderatör (`roomAdmin: true`) olarak katılır; `ADAY` yalnızca kendi mülakatına girebilir. `TAMAMLANDI` veya `IPTAL` durumundaki odalara tüm roller için giriş engellenir (`400`).
   - **Frontend (`frontend/src/app/room/[id]/page.tsx`, `room-chat.css`):** `@livekit/components-react` + `@livekit/components-styles` + `livekit-client` ile sistem içi canlı görüntülü görüşme odası kuruldu.
     - Tüm LiveKit kontrol ve sohbet metinleri Türkçeleştirildi (**Mikrofon**, **Kamera**, **Ekran Paylaş**, **Tam Ekran / Küçült**, **Sohbet**, **Ayrıl**, **Sesi Başlat**, **Mesaj yazın...**).
     - **Tam Ekran** butonu LiveKit alt kontrol çubuğuna (`Ekran Paylaş` sağına) eklendi.
     - Sohbet paneli LiveKit koyu gri zemininde (`--lk-bg2`), gönderilenler sağda düz turkuaz (`--color-nexa-cyan-bright`) ve alınanlar solda düz açık gri/beyaz baloncuk olacak şekilde grup sohbeti tarzında biçimlendirildi.
   - **Toplantı Detayları & Notlar (`/meetings/[id]`, `/tech-meetings/[id]`):** Görüşme bilgileri, düzenlenebilir **Toplantı Notları**, **Admin Ön Görüşme Notu**, **Admin & Teknik Sorumlu Değerlendirmeleri** ve **Genel / Admin / Teknik Sorumlu Puan Ortalamaları** tek sayfada toplandı.
   - **Toplantı Tabloları (`meetings`, `tech-meetings`, `my-meetings`):** Gereksiz `ID` sütunu kaldırıldı; `✓` (Tamamla) ve `✕` (İptal) ikon butonları tooltip'li olarak `Görüşmeye Katıl` butonunun sağına alındı; tamamlanan/iptal edilen toplantılarda tüm rollerde oda katılım butonu pasif hale getirildi.

4. **Aday Davet Linki (`/invite`) & Zorunlu İlk Giriş KVKK Pop-up'ı:**
   - **Backend (`security.py`, `schemas/auth.py`, `auth_service.py`, `applicants.py`, `auth.py`):** Yeni DB tablosu gerektirmeden 7 gün geçerli `purpose="candidate_invite"` imzalı JWT ile `POST /api/v1/applicants/{id}/invite`, `GET /api/v1/auth/invite?token=...` ve `POST /api/v1/auth/invite/accept` uçları eklendi (hesap açılınca link tek kullanımlık olarak `409` döner).
   - **Frontend (`/invite/page.tsx`, `candidate/page.tsx`, `KvkkModal.tsx`, `ClientLayout.tsx`, `Sidebar.tsx`, `profile/page.tsx`):**
     - Admin `/candidate` ekranındaki **Form Gönder** (sabit genişlikte `Form Gönder` / `Gönderildi`) gerçek davet linkini üretip kopyalanabilir modalda sunar.
     - Sidebar'dan `KVKK Onay Metni` sekmesi kaldırıldı; `kvkkApproved = false` olan her aday panele girdiğinde kapatılamayan zorunlu **KVKK Pop-up Modalı** açılır. Onaylanan metin `/profile` kartından salt-okunur görüntülenebilir.

5. **Sınav Cevap Karşılaştırması (Doğru / Yanlış Analizi) & Aday Sınav Ekranı Düzeltmeleri:**
   - `database/schema/01_init_schema.sql` (`exam_assignments.answers JSONB`), `database/queries/tests.sql` (`submit_exam_score` cevap kaydı + `get_assignment_review` + `e.question_count`) ve `GET /api/v1/exams/assignments/{assignment_id}/review` eklendi.
   - Admin/Teknik Sorumlu aday detay → **Sınavlar** sekmesinde tamamlanan sınavlar için **"Cevapları İncele"** modalı (Toplam/Doğru/Yanlış/Başarı özeti + şık bazlı yeşil/kırmızı karşılaştırma) eklendi.
   - Aday ekranında (`my-exams`) **Alınan Puan** sütunu kaldırıldı ve sabit `10` soru hatası yerine PostgreSQL'den gelen gerçek `question_count` gösterildi.
   - Yeni sınav oluşturma (`exams/new`) ekranına belirgin 3 sütunlu **Sınav Ayarları Kartı** (Sınav Türü, Süre, Geçme Notu) eklendi; toplu sınav atama/kaldırmada tek özet toast gösterilecek şekilde düzenlendi.

6. **Bağımsız Aday Yorumları (`applicant_comments`) & Sade 1–5 Değerlendirme Ölçeği:**
   - `01_init_schema.sql` içine `applicant_comments` tablosu, `applicants.sql` içine `list_applicant_comments` / `insert_applicant_comment` sorguları ve `GET/POST /api/v1/applicants/{id}/comments` uçları eklendi.
   - Aday detay → **Yorumlar** sekmesi puanlamadan bağımsız serbest yorum akışı ve ekleme formuna dönüştürüldü.
   - Değerlendirme ekranlarında (`evaluation`, `evaluation/[id]`, `tech-evaluation`, `candidate/[id]`) 0–100 slider ve `Max Puan` alanları kaldırılıp sade **1–5 ölçek** standardına geçildi.

7. **CV Yükleme (Aday) / CV İndirme & İsteğe Bağlı OCR Analizi (Admin & Teknik Sorumlu) + Kurumsal UI İnce Ayarları:**
   - Aday paneline (`my-status`) **Özgeçmiş (CV) Dosyam** kartı (PDF/görsel yükleme, güncelleme, indirme) eklendi.
   - Admin/Teknik Sorumlu aday detayında (`candidate/[id]`) CV yükleme kaldırıldı; 2×2 simetrik **Başvuru Durumu** (Düzenle modunda aktif `✓ Kabul Et` / `✕ Reddet` + atomik Kaydet/İptal) | **CV Durumu** (`CV İndir`) ve **Form Durumu** | **OCR Analizi** (`Görüntüle` — tıklandığında yüklenir) düzeni kuruldu.
   - Header, Profil ve Kullanıcı Detay'daki tüm rol rozetleri, kral tacı/emojiler, `Aktif Oturum` ve yetki listesi kaldırıldı.
   - `/users` sayfası teknik şart gereği yalnızca **Admin**, **Teknik Sorumlu** ve **`KABUL_EDILDI`** adayları gösterecek şekilde filtrelendi; çok kelimeli isim bölme (`İsim` / `Soyisim`) düzeltildi.
   - `Sidebar` alt rota aktif vurgusu (`/exams/new`, `/candidate/new` vb.), `LoginForm` çıkış sonrası buton takılma düzeltmesi ve tüm tablolarda hafif gri zebra satır (`--color-table-stripe: #f5f7fa`) uygulandı.

---

### 🔥 2. YAKUP KARATAŞ'IN YAPMASI GEREKENLER (ÖNCELİK SIRASIYLA)

1. **⚠️ ÖNEMLİ — OCR Analizi Optimizasyonu (`backend/app/ocr/unlimited_ocr_engine.py`, `cv_parser.py`, `preprocessor.py`):**
   - **Hız & Performans:** PDF/görsel CV yükleme ve OCR işleme süresinin optimize edilmesi (büyük/çok sayfalı PDF'lerde gecikme ve bellek kullanımının azaltılması, SGLang / Transformers / PyMuPDF fallback geçişlerinde temiz timeout yönetimi).
   - **Çıkarım Kalitesi (`CVParser`):** Türkçe ve İngilizce CV'lerde yetkinlik (`skills`), deneyim yılı (`experience_years`), telefon, konum ve eğitim çıkarım kurallarının iyileştirilmesi; Türkçe karakter (ğ, ü, ş, ı, ö, ç) ve çok sütunlu modern CV tasarımlarında metin bozulmalarının/yanlış eşleşmelerin giderilmesi.
   - **Gerçek Model Doğrulaması:** Sunumda kullanılacak OCR modunun (`sglang` / `transformers` / `PyMuPDF` fallback) gerçek örnek CV dosyaları (hem metin tabanlı PDF hem taranmış görsel PDF/PNG) üzerinde canlı test edilip belgelenmesi.

2. **Yeni Backend & DB Akışlarının Canlı Test Suite'e Eklenmesi (`backend/tests/test_database_flows.py`):**
   - Yeni şema güncellemelerini (`python -m app.db.init_db`) kendi PostgreSQL ortamında uygulayıp şu yeni uçlar için `NEXA_TEST_DB=1` regresyon testlerinin eklenmesi:
     - `exam_assignments.answers` kaydı + `GET /api/v1/exams/assignments/{id}/review` (doğru/yanlış sayımı + yetki kontrolü).
     - `applicant_comments` tablosu + `GET/POST /api/v1/applicants/{id}/comments` (Admin/Teknik izinli, Aday 403).
     - `POST /api/v1/applicants/{id}/invite`, `GET /api/v1/auth/invite`, `POST /api/v1/auth/invite/accept` (tek kullanımlık `409` kontrolü dahil).
     - `POST /api/v1/interviews/{id}/token` (RBAC + `TAMAMLANDI`/`IPTAL` durumlarında `400` oda kilidi).

3. **Açık Veritabanı Politikası:**
   - Yinelenen sınav atamasına (`assign_exam_to_applicant`) izin verilip verilmeyeceğinin netleştirilmesi (istenirse `UNIQUE(exam_id, applicant_id)` kısıtı eklenmesi).

---

### 🧩 3. Geriye Kalan Küçük Düzeltmeler & Teslim / Sunum Hazırlığı

1. **Küçük Konsol Uyarılarının Temizlenmesi (Frontend):**
   - `NexaBrand.tsx` içindeki `logo-icon.svg` Next.js `<Image>` aspect-ratio uyarısının (`style={{ height: "auto" }}`) giderilmesi.
   - İstenirse `frontend/next.config.ts` içindeki `partialPrefetching: true` kapatılarak dev modundaki `CLOSED writable stream` uyarısının susturulması.
2. **ER Diyagramı Güncellemesi:**
   - `nexa_er_diagram.drawio.xml` dosyasına yeni eklenen **`applicant_comments`** tablosunun ve **`exam_assignments.answers`** (JSONB) sütununun işlenmesi.
3. **Canlı Demo & HTTPS Provasi:**
   - Çoklu cihazda LiveKit kamera/mikrofon testi için `cloudflared tunnel --url http://localhost:3000` (veya `ngrok`) ile HTTPS üzerinden son uçtan uca demo provası yapılması (`ADMIN` → `ADAY (/invite + KVKK + CV + Sınav + Mülakat)` → `TEKNIK_SORUMLU (OCR + Cevap İnceleme + Değerlendirme + Yorum + Mülakat)` → `ADMIN (Kabul Et + Kullanıcılar + CSV Export)`).
