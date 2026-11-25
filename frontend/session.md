# NEXA Frontend Geliştirme Raporu ve Mimari Özeti (session.md)

Bu dosya, Nexa İşe Alım ve Aday Değerlendirme Sistemi'nin **`nexa/frontend`** projesinde şu ana kadar gerçekleştirilen tüm mimari tasarımları, güvenlik yükseltmelerini, arayüz standardizasyonlarını, rota yapısını ve bileşen detaylarını kayıt altına alır.

---

## 1. Teknoloji Yığını ve Güvenlik Güncellemeleri

- **Framework:** Next.js **16.4.6** (App Router — güvenlik açığı nedeniyle `16.4.3` → `16.4.6` sürümüne yükseltildi; `next.config.ts` içinde `experimental.agentUpgrade: "security"` ve `cacheComponents: true` aktif)
- **Kütüphane & Dil:** React 19.3.0, TypeScript 5.x
- **Stil & Tasarım Sistemi:** Tailwind CSS v4 (`@theme` ile merkezi renk paleti [`src/app/globals.css`](src/app/globals.css))
- **BFF (Backend-for-Frontend) Proxy:** Next.js 16 App Router Proxy standardı ([`src/proxy.ts`](src/proxy.ts))

---

## 2. Merkezi Renk Paleti ve Bileşen Standardizasyonu (`globals.css` & `Button.tsx`)

Tailwind CSS v4 resmi `@theme` yapısıyla tüm uygulama renkleri [`src/app/globals.css`](src/app/globals.css) içinde tek merkezde tanımlandı:

- **Nexa Marka Renkleri:** `--color-nexa-navy` (`#05023a`), `--color-nexa-blue` (`#0d428c`), `--color-nexa-blue-light` (`#0d76b6`), `--color-nexa-sky` (`#0d7dcd`), `--color-nexa-cyan` (`#03f3e9`).
- **Yüksek Kontrastlı (WCAG AA) Buton Token'ları:**
  - `Dışa Aktar` (`--color-ui-export`): `#0d76b6` (hover `#0a5d91`)
  - `Ekle / Kaydet` (`--color-ui-add`, `--color-ui-save`): `#047857` (hover `#065f46`)
  - `Birincil` (`--color-ui-primary`): `#0d428c` (hover `#092669`)
  - `Sil / İptal` (`--color-ui-danger`): `#dc2626` (hover `#b91c1c`)
  - `Çerçeveli Butonlar` (`--color-ui-outline-border`): `#0d76b6`
- **Tek Tip Buton Bileşeni (`Button.tsx`):** Tüm sayfalardaki `Dışa Aktar`, `Ekle`, `Düzenle`, `Sil`, `Görüntüle` butonları ortak `<Button />` bileşenine bağlandı; `variant="export"` standart indirme ikonunu kendi içinde barındırır.
- **Tablo (`CrudList.tsx`):**
  - Çift "Dışa Aktar" butonu sorunu giderildi (`hideExportBar` varsayılan `true`).
  - Anlık filtreleme yapıldığı için gereksiz "Filtrele" butonu kaldırıldı; yalnızca aktif filtre olduğunda etkinleşen `Temizle` butonu bırakıldı.
  - Zebra satır stili ve numaralı sayfalama (`Önceki`, `1`, `2`, `...`, `Sonraki`) eklendi.
- **Sidebar (`Sidebar.tsx`):** Gereksiz sayı rozetleri (`badge`) kaldırılarak sade tasarıma geçildi.

---

## 3. Next.js 16 Dynamic Routes Standardı (`/[kaynak]/[id]`)

Tüm modüller Next.js 16 resmi App Router RESTful kaynak standardına (`page.tsx`, `new/page.tsx`, `[id]/page.tsx`) ve `use(params)` + `<Suspense>` yapısına taşındı (`/read/` ara klasörleri kaldırıldı):

### 👑 Admin Modülü (`src/app/(admin)/`)
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/admin-dashboard` | `(admin)/admin-dashboard/page.tsx` | 3 kartlı sade Admin Paneli (Aday, Sınav, Toplantı Yönetimi) |
| `/candidate` | `(admin)/candidate/page.tsx` | Aday Yönetimi (Puan sütunu kaldırıldı; `Form Gönder` + `Görüntüle` aksiyonları) |
| `/candidate/new` | `(admin)/candidate/new/page.tsx` | Açık gri kart tasarımında yeni aday ekleme formu |
| `/candidate/[id]` | `(admin)/candidate/[id]/page.tsx` | 5 klasör sekmeli (`Genel Bilgiler`, `Sınavlar`, `Değerlendirmeler`, `Toplantılar`, `Yorumlar`) aday detay/düzenle/sil |
| `/users` | `(admin)/users/page.tsx` | Kullanıcı Yönetimi (`Rol`, `Eklenme Tarihi`, `İsim`, `Soyisim`, `Email`, `Telefon`) |
| `/users/[id]` | `(admin)/users/[id]/page.tsx` | Seçilen kullanıcının kendi detay, rol güncelleme ve silme ekranı |
| `/exams` | `(admin)/exams/page.tsx` | Sınav Yönetimi (`Oluşturulma Tarihi`, `Tür`, `Soru Sayısı`, `Aktif Kişi Sayısı`) |
| `/exams/new` | `(admin)/exams/new/page.tsx` | Dinamik soru/seçenek editörüyle yeni sınav oluşturma |
| `/exams/[id]` | `(admin)/exams/[id]/page.tsx` | **Çift kutulu `Sınavı Adaya Ata` ekranı** (`Kişiye Sınav Ata` ⇄ `Atamayı Kaldır`) + Sınav Detayları & satır içi soru düzenleme |
| `/evaluation` | `(admin)/evaluation/page.tsx` | Değerlendirmeler Yönetimi ve yeni kriter ekleme |
| `/evaluation/[id]` | `(admin)/evaluation/[id]/page.tsx` | Değerlendirme detayları, 1-5 ölçek önizlemesi, düzenle/dışa aktar/sil |
| `/meetings` | `(admin)/meetings/page.tsx` | Online mülakat planlama ve liste ekranı |

### 💻 Teknik Sorumlu Modülü (`src/app/(supervisor)/`)
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/supervisor-dashboard` | `(supervisor)/supervisor-dashboard/page.tsx` | 3 kartlı Teknik Sorumlu Paneli |
| `/tech-candidate` | `(supervisor)/tech-candidate/page.tsx` | Puan sütunu kaldırılmış sade Aday Yönetimi |
| `/tech-candidate/[id]` | `(supervisor)/tech-candidate/[id]/page.tsx` | Aday teknik inceleme ve değerlendirme ekranı |
| `/tech-evaluation` | `(supervisor)/tech-evaluation/page.tsx` | Teknik değerlendirme kriterleri listesi |
| `/tech-evaluation/[id]` | `(supervisor)/tech-evaluation/[id]/page.tsx` | Kriter detay ve düzenleme sayfası |
| `/tech-exams` | `(supervisor)/tech-exams/page.tsx` | Teknik sınav sonuçları takibi |
| `/tech-meetings` | `(supervisor)/tech-meetings/page.tsx` | Online teknik görüşmeler |

### 👤 Aday Modülü (`src/app/(candidate)/`) & Ortak Sayfalar
| URL | Dosya Yolu | Açıklama |
| :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Rol bazlı kurumsal giriş formu (`LoginForm.tsx`) |
| `/profile` | `src/app/profile/page.tsx` | Aktif kullanıcının profil, şifre ve yetki sayfası |
| `/my-status` | `(candidate)/my-status/page.tsx` | Aday Paneli (Sınavlarım & Toplantılarım kartları) |
| `/my-exams` | `(candidate)/my-exams/page.tsx` | Adaya atanan sınavlar (`Çöz` / `Çözüldü`) |
| `/my-exams/[id]/solve` | `(candidate)/my-exams/[id]/solve/page.tsx` | Çoktan seçmeli sınav çözme ekranı |
| `/my-meetings` | `(candidate)/my-meetings/page.tsx` | Online görüşme bağlantıları |
| `/kvkk` | `(candidate)/kvkk/page.tsx` | KVKK onay metni ve dijital onay |

---

## 4. Durum Yönetimi (`AuthContext.tsx`)

`src/context/AuthContext.tsx` üzerinden tüm CRUD işlemleri desteklenmektedir:
- **Auth & Kullanıcılar:** `login`, `logout`, `updateCurrentUser`, `updateUser`, `deleteUser`
- **Adaylar:** `addApplicant`, `updateApplicant`, `deleteApplicant`, `updateApplicantStatus`, `addPreInterviewNotes`, `approveKVKK`
- **Sınavlar:** `addExam`, `updateExam`, `deleteExam`, `assignExamToApplicant`, `unassignExamFromApplicant`, `completeExam`
- **Değerlendirme & Mülakat:** `addCriteria`, `updateCriteria`, `deleteCriteria`, `addEvaluation`, `scheduleInterview`

---

## 5. Doğrulama
- `npx next --version` → `Next.js v16.4.6`
- `npx tsc --noEmit` → **0 hata**
