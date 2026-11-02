# NEXA Frontend Geliştirme Raporu ve Mimari Özeti (session.md)

Bu dosya, Nexa İşe Alım ve Aday Değerlendirme Sistemi'nin **`nexa/frontend`** projesinde gerçekleştirilen mimari tasarım, sayfa rotaları, durum yönetimi ve bileşen yapısını detaylandırmaktadır.

---

## 1. Proje Mimarisi ve Teknoloji Yığını

- **Framework:** Next.js 16.4.3 (App Router mimarisi)
- **Kütüphane & Dil:** React 19.3.0, TypeScript 5.x
- **Stil & Tasarım:** Tailwind CSS v4, modern cam efekti (glassmorphism), özel renk paletleri (#05023a, #0d428c, #0d7dcd, #03f3e9)
- **BFF (Backend-for-Frontend) Proxy:** Next.js 16 App Router Proxy standardı (`src/proxy.ts`)
- **İkonografi:** Saf SVG vektörel ikonlar (ek harici bağımlılık gerektirmeden optimize edilmiş)

---

## 2. Rol Bazlı Rota Yapısı (Route Groups)

Next.js 16 App Router standardında parantezli klasörler URL yolunu kirletmeden grup bazlı mantıksal ayrım ve özel layout sarmalaması sağlar:

### 👑 Admin Modülü (`src/app/(admin)/`)
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/admin-dashboard` | `(admin)/admin-dashboard/page.tsx` | Sistem özeti, temel KPI kartları, son başvurular ve grafikler |
| `/candidate` | `(admin)/candidate/page.tsx` | Aday havuzu listesi, çoklu filtreleme, sıralama, CSV export |
| `/candidate/new` | `(admin)/candidate/new/page.tsx` | Yeni aday kayıt formu (İsim, Soyisim, İletişim, Pozisyon) |
| `/candidate/read/[id]` | `(admin)/candidate/read/[id]/page.tsx` | Aday detayları, ön görüşme notları ve değerlendirme geçmişi |
| `/users` | `(admin)/users/page.tsx` | Admin, teknik sorumlu ve kabul edilen adayların kullanıcı listesi |
| `/exams` | `(admin)/exams/page.tsx` | Sınav listesi, sınav-aday atama modalı |
| `/exams/new` | `(admin)/exams/new/page.tsx` | Karakter, Teknik ve İngilizce test oluşturma & soru editörü |
| `/evaluation` | `(admin)/evaluation/page.tsx` | Değerlendirme başlıkları, puan skalası ve aday değerlendirme |
| `/meetings` | `(admin)/meetings/page.tsx` | Online görüşme / mülakat planlama ve bağlantı oluşturma |

### 💻 Teknik Sorumlu Modülü (`src/app/(supervisor)/`)
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/supervisor-dashboard`| `(supervisor)/supervisor-dashboard/page.tsx` | Teknik kontrol paneli, bekleyen teknik incelemeler |
| `/tech-candidate` | `(supervisor)/tech-candidate/page.tsx` | Teknik aşamadaki adayların listesi ve filtreleme |
| `/tech-candidate/read/[id]` | `(supervisor)/tech-candidate/read/[id]/page.tsx` | Aday teknik inceleme ve mülakat değerlendirmesi |
| `/tech-evaluation` | `(supervisor)/tech-evaluation/page.tsx` | Teknik kriterler ve puanlama yönetimi |
| `/tech-exams` | `(supervisor)/tech-exams/page.tsx` | Teknik sınavlar ve aday çözüm sonuçları |
| `/tech-meetings` | `(supervisor)/tech-meetings/page.tsx` | Teknik sorumlunun online görüşme takvimi |

### 👤 Aday Modülü (`src/app/(candidate)/`)
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/my-status` | `(candidate)/my-status/page.tsx` | Aday başvuru aşama takip çizelgesi (Timeline) |
| `/my-exams` | `(candidate)/my-exams/page.tsx` | Adaya atanan sınavlar listesi (Bekliyor / Tamamlandı) |
| `/my-exams/[id]/solve` | `(candidate)/my-exams/[id]/solve/page.tsx`| Çoktan seçmeli online test çözme ekranı |
| `/my-meetings` | `(candidate)/my-meetings/page.tsx` | Görüşme tarihi, saati ve online toplantı bağlantısı |
| `/kvkk` | `(candidate)/kvkk/page.tsx` | KVKK aydınlatma metni ve dijital onay mekanizması |

### 🌐 Ortak Sayfalar
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Rol bazlı giriş sayfası (`LoginForm.tsx`) |
| `/profile` | `src/app/profile/page.tsx` | Tüm roller için ortak profil görüntüleme ve güncelleme |

---

## 3. Temel Bileşenler ve Tasarım Sistemi

### 3.1. `ClientLayout.tsx` ve `Sidebar.tsx`
- Masaüstü ve mobilde esnek çalışan, katlanabilir (collapsed) sol menü desteği.
- `Sidebar.tsx` aktif role göre sadece o rolün yetkili olduğu menüleri listeler.
- Menü öğelerinde bekleyen aday sayısı, yeni atanan sınav sayısı ve yaklaşan mülakat sayıları için anlık rozetler (`badge`) bulunur.

### 3.2. `Header.tsx` ve `HeaderProfile.tsx`
- Kurumsal Nexa logosu (`HeaderLogo.tsx`) ile sol menü açıp kapama butonu yer alır.
- Sağ üstte oturum açmış kullanıcının adı, e-posta adresi, rol rozeti ve avatarı gösterilir.
- Avatar tıklandığında açılan profil menüsünden:
  - **Profilim & Bilgilerimi Düzenle** seçeneğiyle `/profile` sayfasına gidilir.
  - **Çıkış Yap** seçeneğiyle çerezler temizlenerek oturum sonlandırılır.

### 3.3. `CrudList.tsx` (Ortak Tablo ve Veri Yönetimi)
- Adaylar, kullanıcılar ve sınavlar gibi tüm veri listelerinde kullanılan jenerik bileşen:
  - Kolon bazlı arama ve çoklu filtreleme (metin, dropdown, sayı).
  - Kolon başlıklarına tıklanarak çift yönlü sıralama (Ascending / Descending).
  - Sayfalama (sayfa başı 10, 25, 50 kayıt seçimi).
  - Listelenen veriyi tek tıkla CSV dosyası olarak dışa aktarma (Export to CSV).

### 3.4. `LoginForm.tsx` (Rol Bazlı Giriş Formu)
- Nexa marka renkleri ve kırık beyaz (off-white) kart tasarımı.
- Form gönderildiğinde girilen kullanıcı veya e-posta bilgisini analiz eder:
  - `ADMIN` rolü ise ➔ `/admin-dashboard`
  - `TEKNIK_SORUMLU` rolü ise ➔ `/supervisor-dashboard`
  - `ADAY` rolü ise ➔ `/my-status`
- Gerekli çerezleri (`user_role` ve `token`) otomatik olarak tarayıcıya yazar.

---

## 4. Durum Yönetimi: `AuthContext.tsx`

`src/context/AuthContext.tsx` dosyası uygulamanın veri deposu ve iş mantığını yönetir:

1. **Kullanıcı & Rol Durumu:**
   - `currentUser`, `currentRole`, `currentApplicant`
2. **Kimlik Doğrulama Aksiyonları:**
   - `login(identifier, password)`: Rol bazlı giriş ve hedef rota tespiti.
   - `logout()`: Oturum sonlandırma ve çerez temizleme.
   - `updateCurrentUser(updates)`: Profil bilgilerini güncelleme (aynı zamanda aday kaydı varsa senkronize etme).
3. **Aday Süreçleri:**
   - `addApplicant`: Yeni aday kaydetme.
   - `updateApplicantStatus`: Statü güncelleme (`KABUL_EDILDI` olduğunda adayı otomatik olarak `users` listesine ekleme).
   - `addPreInterviewNotes`: Ön görüşme notu kaydetme.
   - `addEvaluation`: Değerlendirme puanı ve yorumu ekleme.
4. **Sınav & Mülakat Süreçleri:**
   - `addExam`: Karakter, Teknik ve İngilizce sınavı oluşturma.
   - `assignExamToApplicant`: Sınavı adaya atama.
   - `completeExam`: Adayın sınavı tamamlayıp puan alması.
   - `addCriteria`: Yeni değerlendirme kriteri tanımlama.
   - `scheduleInterview`: Online toplantı planlama.
   - `approveKVKK`: Adayın KVKK onayını tarih damgasıyla kaydetme.

---

## 5. Backend-for-Frontend (BFF) Güvenlik Katmanı: `src/proxy.ts`

- Next.js 16 standartlarında çalışan `src/proxy.ts` dosyası:
  1. `/api/*` yollarını backend API adresine iletir (`rewrite`).
  2. Çerezlerdeki oturum anahtarını `Authorization: Bearer <token>` başlığına dönüştürür.
  3. Rol kontrolü yaparak yetkisiz rota geçişlerini engeller (`user_role` çerezi üzerinden).
  4. Temel güvenlik başlıklarını (CORS, Clickjacking, MIME sniffing koruması) ekler.

---

## 6. Kalite Güvenliği & Test

Tüm TypeScript tür denetimleri düzenli olarak çalıştırılmıştır:
```powershell
npx tsc --noEmit
```
Tüm sayfalar ve bileşenler **0 hata (zero errors)** ile derlenmektedir.
