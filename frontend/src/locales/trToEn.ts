export type Lang = "tr" | "en";

/**
 * Curated Turkish -> English UI dictionary covering every screen, table,
 * button, status badge, modal, placeholder, tooltip, and toast in Nexa HR.
 */
export const TR_TO_EN: Record<string, string> = {
  // Brand & Meta
  "Nexa İnsan Kaynakları Portalı": "Nexa Human Resources Portal",
  "Yükleniyor...": "Loading...",
  "Menüyü Aç": "Open Menu",
  "Menüyü Kapat": "Close Menu",
  "Bildirimi kapat": "Close notification",
  "Kapat": "Close",
  "İptal": "Cancel",
  "İptal Et": "Cancel",
  "Kaydet": "Save",
  "Kaydediliyor...": "Saving...",
  "Düzenle": "Edit",
  "Sil": "Delete",
  "Siliniyor...": "Deleting...",
  "Geri Dön": "Go Back",
  "Görüntüle": "View",
  "İndir": "Download",
  "Temizle": "Clear",
  "Filtreleri Temizle": "Clear Filters",
  "CV Filtreleri": "CV Filters",
  "CV Konumu": "CV Location",
  "Beceriler (virgülle ayırın)": "Skills (comma-separated)",
  "Minimum Deneyim": "Minimum Experience",
  "Deneyim Birimi": "Experience Unit",
  "Yıl": "Years",
  "Ay": "Months",
  "yıl": "yr",
  "ay": "mo",
  "dakika": "min",
  "Dakika": "Minutes",
  "dk": "min",
  "sn": "sec",
  "sayfa": "pages",
  "Eğitim": "Education",
  "CV Metninde Ara": "Search CV Text",
  "Filtreleri Uygula": "Apply Filters",
  "CV sonuçları yükleniyor...": "Loading CV results...",
  "CV filtreleri uygulanamadı.": "Could not apply CV filters.",
  "CV sonuç sayfaları": "CV result pages",
  "Bu Sayfayı Dışa Aktar": "Export This Page",
  "Dışa Aktar": "Export",
  "Dışa Aktar (CSV)": "Export (CSV)",
  "Verileri CSV / Excel formatında dışa aktar": "Export data as CSV / Excel",
  "Verileri CSV formatında indir": "Download data as CSV",
  "Tabloda ara...": "Search table...",
  "Kayıt bulunamadı.": "No records found.",
  "Sayfa başı:": "Per page:",
  "Önceki": "Previous",
  "Sonraki": "Next",
  "Tümü": "All",
  "Seçiniz": "Select",
  "Başarılı": "Success",
  "Hata": "Error",
  "Uyarı": "Warning",
  "Bilgi": "Info",
  "Geçersiz değer": "Invalid value",
  "Boş / Kayıt Yok": "Empty / No Record",
  "Tarih Aralığı": "Date Range",
  "Başlangıç Tarihi": "Start Date",
  "Bitiş Tarihi": "End Date",
  "Tamam": "Done",
  "Takvimden tarih aralığı seç": "Select date range from calendar",
  "Sırala": "Sort",
  "Eylemler": "Actions",
  "İşlemler": "Actions",
  "Ekle": "Add",
  "Detay": "Details",
  "Sınav": "Exam",
  "Kayıt:": "Registered:",
  "Tür:": "Type:",
  "Ölçek:": "Scale:",
  "Nexa Ekibi": "Nexa Team",
  "E-posta Adresi": "Email Address",
  "Telefon Numarası": "Phone Number",
  "Unvan / Başvurulan Pozisyon": "Title / Applied Position",
  "Departman / Birim": "Department / Unit",
  "İkametgah / Adres": "Residence / Address",
  "Hakkımda / Profesyonel Biyografi": "About Me / Professional Bio",
  "Bilgilerinizi düzenleyip kaydederek sistemdeki kaydınızı güncel tutun.":
    "Edit and save your details to keep your profile up to date.",
  "Güvenlik & Şifre": "Security & Password",
  "Hesap güvenliğinizi korumak için güçlü bir şifre kullanın.":
    "Use a strong password to keep your account secure.",
  "Şifreyi Güncelle": "Update Password",
  "Aday Başvuru Durumu": "Candidate Application Status",
  "Onaylanan KVKK Metnini Görüntüle": "View Approved Privacy Policy",
  "Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.":
    "Welcome! Select one of the modules below to get started.",
  "Aday Başvuru Detayına Git →": "Go to Candidate Application →",
  "Aday henüz özgeçmiş (CV) yüklememiş; CV yüklendiğinde OCR analizi burada görüntülenecektir.":
    "The candidate has not uploaded a resume (CV) yet; OCR analysis will appear here once uploaded.",
  "Admin ve Teknik Sorumlu'nun aday hakkında puandan bağımsız olarak paylaştığı serbest yorumlar.":
    "Independent comments shared by Admin and Technical Supervisor about the candidate.",
  "Henüz bağımsız yorum eklenmemiş.": "No independent comments added yet.",
  "Cevapları İncele": "Review Answers",
  "Sınav Yönetimine Git": "Go to Exam Management",
  "Toplantı Yönetimine Git": "Go to Meeting Management",
  "← Aday Listesine Dön": "← Back to Candidate List",
  "← Değerlendirmelere Dön": "← Back to Evaluations",
  "← Kullanıcı Listesine Dön": "← Back to Users List",
  "← Sınav Listesine Dön": "← Back to Exam List",
  "← Sınavlarıma Dön": "← Back to My Exams",
  "Sınav Listesine Dön": "Back to Exam List",
  "Sınav Türü": "Exam Type",
  "Sınav Süresi": "Exam Duration",
  "Geçme Notu (Opsiyonel)": "Passing Score (Optional)",
  "Adayın başarılı sayılması için gereken en düşük puan.":
    "Minimum score required for the candidate to pass.",
  "Atanabilecek aday kalmadı.": "No more candidates available to assign.",
  "Bu sınava henüz soru eklenmemiş. Düzenle butonuna tıklayarak soru ekleyebilirsiniz.":
    "No questions have been added to this exam yet. Click Edit to add questions.",
  "Henüz bu sınava atanmış aday yok.": "No candidates assigned to this exam yet.",
  "Sınav sonucunuz sisteme işlendi. Değerlendirme sürecini profilinizden takip edebilirsiniz.":
    "Your exam result has been recorded. You can track the evaluation process from your profile.",
  "Sınavı Tamamla & Kaydet": "Complete & Submit Exam",
  "Kriteri Kaydet": "Save Criterion",
  "Değerlendirici Yorum Alanı": "Evaluator Comment Field",
  "Cevap Kutusu (Aday detay ekranından değerlendirme eklerken doldurulur)":
    "Response Box (Filled in when adding an evaluation on the candidate detail page)",
  "Başvuru sürecinizi takip etmek için şifrenizi belirleyip giriş yapın.":
    "Set your password and sign in to track your application process.",
  "Yeni Şifre (en az 8 karakter)": "New Password (at least 8 characters)",
  "Şifre Tekrar": "Confirm Password",
  "Giriş Ekranına Git": "Go to Login Screen",
  "Bu aday için sistemde zaten aktif bir kullanıcı hesabı bulunuyor. Aday doğrudan giriş ekranından oturum açabilir; KVKK onayı henüz verilmediyse ilk girişte pop-up otomatik açılır.":
    "This candidate already has an active user account. They can sign in directly; if privacy consent has not been given yet, the consent popup will appear automatically on first login.",
  "Bu tek kullanımlık bağlantı": "This single-use link is valid for",
  "geçerlidir. Aday linki açtığında kendi şifresini belirler ve panele ilk girişinde zorunlu KVKK onay ekranını görür.":
    ". When the candidate opens the link, they set their password and see the mandatory privacy consent screen on first login.",
  "KVKK Aydınlatma & Açık Rıza Metni": "Privacy Notice & Explicit Consent",
  "6698 Sayılı Kişisel Verilerin Korunması Kanunu — Belge: KVKK-2026-NX":
    "Personal Data Protection Law No. 6698 — Document: KVKK-2026-NX",
  "6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında, kişisel verileriniz şirketimiz tarafından aşağıda açıklanan amaçlar doğrultusunda işlenmektedir.":
    "Under Personal Data Protection Law No. 6698, your personal data is processed by our company for the purposes outlined below.",
  "Şirketimiz, işe alım ve aday değerlendirme süreçleri kapsamında veri sorumlusu sıfatıyla hareket etmektedir.":
    "Our company acts as the data controller within the scope of recruitment and candidate evaluation processes.",
  "Başvuru süreçlerinin yürütülmesi, yetkinlik ve teknik sınavların uygulanması, çevrimiçi mülakat organizasyonu, iletişim faaliyetlerinin gerçekleştirilmesi ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenmektedir.":
    "Processed for managing recruitment workflows, administering technical and competency exams, organizing online interviews, communication activities, and fulfilling legal obligations.",
  "Kişisel verileriniz yalnızca yasal zorunluluklar ve yetkili kamu kurumlarıyla sınırlı olmak üzere aktarılabilir; üçüncü taraflarla ticari amaçla paylaşılmaz.":
    "Your personal data may only be transferred as required by law to authorized public institutions and is never shared with third parties for commercial purposes.",
  "Başvuru formları, özgeçmiş belgeleri, elektronik sınav ortamları ve mülakat platformları üzerinden elektronik ortamda toplanmaktadır.":
    "Collected electronically via application forms, resumes, online exam platforms, and interview systems.",
  "Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, amacına uygun kullanılıp kullanılmadığını öğrenme, eksik veya yanlış işlenmişse düzeltilmesini veya silinmesini talep etme haklarına sahipsiniz.":
    "You have the right to learn whether your personal data is processed, request information about it, learn if it is used for its intended purpose, and request correction or deletion if incomplete or inaccurate.",
  "KVKK Aydınlatma ve Açık Rıza Metni'ni okudum, anladım ve kişisel verilerimin belirtilen kapsamda işlenmesini onaylıyorum.":
    "I have read and understood the Privacy Notice & Explicit Consent and consent to the processing of my personal data within the stated scope.",
  "* Onay kutusunu aktifleştirmek için lütfen yukarıdaki metni sonuna kadar kaydırınız.":
    "* Please scroll to the bottom of the text above to enable the checkbox.",
  "Devam edebilmek için lütfen metni sonuna kadar okuduğunuzu onaylayınız.":
    "Please confirm that you have read the full text to continue.",
  "Okudum ve Onaylıyorum": "I Have Read & Accept",
  "Onaylamıyorum (Çıkış Yap)": "Decline (Sign Out)",
  "✓ Bu metin": "✓ This document was approved on",
  "tarihinde onaylanmıştır.": ".",

  // Sidebar & Navigation
  "Genel Bakış": "Overview",
  "Adaylar": "Candidates",
  "Kullanıcılar": "Users",
  "Sınavlar": "Exams",
  "Değerlendirmeler": "Evaluations",
  "Online Mülakatlar": "Online Interviews",
  "Teknik Panel": "Technical Dashboard",
  "Aday İnceleme": "Candidate Review",
  "Kriterler & Puan": "Criteria & Scoring",
  "Teknik Sınavlar": "Technical Exams",
  "Mülakatlarım": "My Interviews",
  "Başvuru Durumum": "My Application Status",
  "Sınavlarım": "My Exams",
  "Online Görüşmeler": "Online Meetings",
  "Çıkış Yap": "Sign Out",
  "Çıkış Yap / Giriş Ekranı": "Sign Out / Login Screen",
  "Hesabım": "My Account",
  "Hesap menüsü ve profilim": "Account menu & profile",
  "Profilim & Bilgilerimi Düzenle": "My Profile & Edit Info",
  "Admin Paneli": "Admin Panel",
  "Teknik Sorumlu Paneli": "Technical Supervisor Panel",
  "Aday Paneli": "Candidate Panel",

  // Login & Invite
  "Kullanıcı adı veya e-posta": "Username or email",
  "Şifre": "Password",
  "Şifreyi göster": "Show password",
  "Şifreyi gizle": "Hide password",
  "Giriş Yap": "Sign In",
  "Giriş Yapılıyor...": "Signing in...",
  "Giriş yapılamadı.": "Sign in failed.",
  "E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.":
    "Incorrect email or password. Please check your credentials and try again.",
  "Aday Hesabınızı Oluşturun": "Create Your Candidate Account",
  "Davet Bağlantısı": "Invitation Link",
  "Davet Bağlantısı Geçersiz": "Invalid Invitation Link",
  "Davet bağlantısı geçersiz veya süresi dolmuş.": "Invitation link is invalid or expired.",
  "Geçersiz davet bağlantısı. Lütfen size iletilen linkin tamamını açın.":
    "Invalid invitation link. Please open the full link sent to you.",
  "Hesap Oluşturuluyor...": "Creating Account...",
  "Hesabınız oluşturuldu. Hoş geldiniz!": "Your account has been created. Welcome!",
  "Hesap oluşturulamadı.": "Could not create account.",
  "Şifreniz en az 8 karakter olmalıdır.": "Password must be at least 8 characters.",
  "Şifreler birbiriyle eşleşmiyor.": "Passwords do not match.",
  "Aday Giriş & KVKK Davet Bağlantısı": "Candidate Login & Privacy Invitation Link",
  "Bağlantıyı manuel olarak kopyalayabilirsiniz.": "You can copy the link manually.",
  "Davet bağlantısı panoya kopyalandı.": "Invitation link copied to clipboard.",
  "Davet bağlantısı oluşturulamadı.": "Could not generate invitation link.",

  // KVKK / Privacy
  "KVKK Onayı:": "Privacy Consent:",
  "KVKK aydınlatma metni onayınız kaydedildi.": "Your privacy consent has been recorded.",
  "KVKK onayı kaydedilemedi.": "Could not save privacy consent.",
  "Onaylandı": "Approved",
  "✓ Onaylandı": "✓ Approved",
  "1. Veri Sorumlusu": "1. Data Controller",
  "2. Kişisel Verilerin İşlenme Amaçları": "2. Purposes of Processing Personal Data",
  "3. Kişisel Verilerin Aktarılması": "3. Transfer of Personal Data",
  "4. Toplama Yöntemi ve Hukuki Sebep": "4. Collection Method and Legal Basis",
  "5. KVKK'nın 11. Maddesi Kapsamındaki Haklarınız": "5. Your Rights Under Data Protection Law",

  // Roles & User Management
  "Admin": "Admin",
  "Admin / İK": "Admin / HR",
  "Yönetici (Admin)": "Administrator (Admin)",
  "Teknik Sorumlu": "Technical Supervisor",
  "Aday": "Candidate",
  "Kullanıcı": "User",
  "Kullanıcı Yönetimi": "User Management",
  "Kullanıcı Detayları": "User Details",
  "Kullanıcı bulunamadı": "User not found",
  "Kullanıcı bilgileri güncellendi.": "User information updated.",
  "Kullanıcı güncellenemedi.": "Could not update user.",
  "Kullanıcı silindi.": "User deleted.",
  "Kullanıcı silinemedi.": "Could not delete user.",
  "Kullanıcıyı sil": "Delete user",
  "Aktif oturum açtığınız kullanıcıyı silemezsiniz": "You cannot delete the currently signed-in user",
  "Aktif Kişi Sayısı": "Active Users",
  "Rol": "Role",
  "Rolü": "Role",
  "Ad Soyad": "Full Name",
  "Ad Soyad:": "Full Name:",
  "İsim": "First Name",
  "Adı": "First Name",
  "Soyisim": "Last Name",
  "E-posta": "Email",
  "E-Posta": "Email",
  "E-posta:": "Email:",
  "Telefon": "Phone",
  "Telefon belirtilmemiş": "Phone not specified",
  "Adres": "Address",
  "Adres (Opsiyonel)": "Address (Optional)",
  "Şehir, İlçe veya Açık Adres": "City, District or Full Address",
  "Departman": "Department",
  "Ünvan": "Title",
  "Hakkında": "About",
  "Fotoğraf": "Photo",
  "İletişim": "Contact",
  "Giriş Tarihi": "Join Date",
  "Eklenme Tarihi": "Date Added",
  "Oluşturulma Tarihi": "Created At",

  // Profile Page
  "Kişisel & İletişim Bilgileri": "Personal & Contact Information",
  "Değişiklikleri Kaydet": "Save Changes",
  "Profiliniz başarıyla güncellendi!": "Your profile has been updated!",
  "Profil bilgileriniz güncellendi.": "Your profile information has been updated.",
  "Profil güncellenemedi.": "Could not update profile.",
  "Değişiklikler sistem genelinde ve başlıkta anında aktif edildi.":
    "Changes are now active across the system and header.",
  "Mevcut Şifre": "Current Password",
  "Yeni Şifre": "New Password",
  "Yeni Şifre Tekrar": "Confirm New Password",
  "Şifreniz güncellendi!": "Your password has been updated!",
  "Şifre güncellenemedi.": "Could not update password.",
  "Gelecek oturumlarınızda yeni şifreniz geçerli olacaktır.":
    "Your new password will be used in future sessions.",
  "Yeni şifre en az 6 karakter olmalıdır.": "New password must be at least 6 characters.",
  "Yeni şifreler birbiriyle eşleşmiyor.": "New passwords do not match.",
  "Kendiniz veya kariyer hedefleriniz hakkında kısa bilgi...":
    "A short bio about yourself or your career goals...",
  "Örn: Bilgi Teknolojileri / Yazılım": "e.g., Information Technology / Software",
  "Örn: Senior Frontend Developer": "e.g., Senior Frontend Developer",
  "Örn: Frontend Developer": "e.g., Frontend Developer",
  "Örn: Kadıköy, İstanbul": "e.g., Kadikoy, Istanbul",
  "Örn: Tolga Seymen": "e.g., Tolga Seymen",
  "Yazılım Geliştirici": "Software Developer",

  // Dashboard Cards & Descriptions
  "Aday Yönetimi": "Candidate Management",
  "Aday ekleme, düzenleme, silme ve not ekleme işlemleri":
    "Add, edit, delete candidates and manage notes",
  "Aday görüntüleme, yorum ekleme": "View candidates and add comments",
  "Adayın katıldığı değerlendirmeleri görüntüleme": "View evaluations for candidates",
  "Sınav Yönetimi": "Exam Management",
  "Sınav oluşturma, düzenleme ve aday atama işlemleri":
    "Create, edit exams and assign to candidates",
  "Değerlendirmeler Yönetimi": "Evaluation Management",
  "Toplantı Yönetimi": "Meeting Management",
  "Toplantı oluşturma, düzenleme ve katılımcı yönetimi":
    "Schedule, manage meetings and participants",
  "Toplantıya katılma": "Join online meetings",
  "Çözülmesi gereken sınavlar": "Exams to be completed",
  "Toplam Sınav": "Total Exams",
  "Toplam Değerlendirme": "Total Evaluations",
  "Toplam Toplantı": "Total Meetings",

  // Candidates & Statuses
  "Aday Ekle": "Add Candidate",
  "Aday Ara...": "Search candidate...",
  "Aday Adı & Soyadı": "Candidate Full Name",
  "Aday Seçin *": "Select Candidate *",
  "Aday bulunamadı": "Candidate not found",
  "Aday bilgileri güncellendi.": "Candidate details updated.",
  "Aday bilgileri güncellenemedi.": "Could not update candidate details.",
  "Aday durumu güncellenemedi.": "Could not update candidate status.",
  "Aday kabul edildi ve kullanıcılar listesine eklendi.":
    "Candidate accepted and added to the users list.",
  "Aday kaydı silindi.": "Candidate record deleted.",
  "Adayı Kabul Et": "Accept Candidate",
  "Adayı Reddet": "Reject Candidate",
  "Kabul Et": "Accept",
  "Reddet": "Reject",
  "Kabul Edildi": "Accepted",
  "Reddedildi": "Rejected",
  "Yeni Başvuru": "New Application",
  "Ön Görüşme": "Pre-Interview",
  "Sınav Aşamasında": "Exam Stage",
  "Mülakat Aşamasında": "Interview Stage",
  "Başvuru Durumu": "Application Status",
  "Başvuru Pozisyonu:": "Applied Position:",
  "Pozisyon:": "Position:",
  "Pozisyon (Opsiyonel)": "Position (Optional)",
  "Aşama:": "Stage:",
  "Durum": "Status",
  "Durumu değiştirmek için önce Düzenle butonuna basın":
    "Click Edit first to change status",
  "Form Durumu": "Form Status",
  "Form Gönder": "Send Form",
  "Gönderildi": "Sent",
  "CV Durumu": "CV Status",
  "CV Yükle": "Upload CV",
  "CV Güncelle": "Update CV",
  "CV Yüklendi": "CV Uploaded",
  "✓ Yüklendi": "✓ Uploaded",
  "CV İndir": "Download CV",
  "CV dosyası indirildi.": "CV file downloaded.",
  "CV dosyası indirilemedi.": "Could not download CV file.",
  "CV dosyası bulunamadı veya indirilemedi.": "CV file not found or could not be downloaded.",
  "CV yüklenirken bir hata oluştu.": "An error occurred while uploading the CV.",
  "Özgeçmiş (CV) Dosyam": "My Resume (CV) File",
  "Özgeçmişiniz (CV) başarıyla yüklendi.": "Your resume (CV) has been uploaded successfully.",
  "Özgeçmişiniz (CV) yüklendi ve analiz edildi.": "Your resume (CV) was uploaded and analyzed.",
  "Özgeçmişiniz indirildi.": "Your resume was downloaded.",
  "Özgeçmişiniz sistemde kayıtlı. Dilerseniz yeni bir PDF/görsel ile güncelleyebilirsiniz.":
    "Your resume is on file. You can upload a new PDF or image to update it.",
  "Değerlendirme süreciniz için güncel özgeçmişinizi PDF veya görsel formatında yükleyebilirsiniz.":
    "Upload your up-to-date resume in PDF or image format for evaluation.",
  "OCR Analizi": "OCR Analysis",
  "Ham OCR Metnini Göster ▼": "Show Raw OCR Text ▼",
  "Ham OCR Metnini Gizle ▲": "Hide Raw OCR Text ▲",
  "Tespit Edilen Yetkinlikler": "Detected Skills",
  "Deneyim": "Experience",
  "Konum": "Location",
  "Genel Bilgiler": "General Info",
  "Admin Ön Görüşme Notu": "Admin Pre-Interview Note",
  "Henüz ön görüşme notu eklenmemiş.": "No pre-interview note added yet.",
  "Ön görüşme notları kaydedildi.": "Pre-interview notes saved.",
  "Ön görüşme notları kaydedilemedi.": "Could not save pre-interview notes.",
  "Yorumlar": "Comments",
  "Yorum kaydedilemedi.": "Could not save comment.",
  "Aday hakkındaki gözlem veya yorumunuzu yazınız...":
    "Write your observation or comment about the candidate...",
  "Aday Profiline Git →": "Go to Candidate Profile →",

  // Exams
  "Yeni Sınav Oluştur": "Create New Exam",
  "Sınav Detayları": "Exam Details",
  "Sınav Adı": "Exam Name",
  "Sınav Başlığı": "Exam Title",
  "Sınav Açıklaması": "Exam Description",
  "Sınav Ara...": "Search exam...",
  "Sınav bulunamadı": "Exam not found",
  "Sınav kaydı bulunamadı": "Exam record not found",
  "Sınav yüklenemedi": "Failed to load exam",
  "Sınav Çözümü": "Take Exam",
  "Sınavı Adaya Ata": "Assign Exam to Candidate",
  "Adaya henüz sınav atanmamış.": "No exams assigned to this candidate yet.",
  "Adaya ek bir sınav hakkı verilsin mi?": "Grant an additional exam attempt to this candidate?",
  "Adaya ek sınav hakkı verildi.": "Additional exam attempt granted.",
  "Ek sınav hakkı verilemedi.": "Could not grant additional exam attempt.",
  "Ek Hak Ver": "Grant Retry",
  "Sınav adaya atandı.": "Exam assigned to candidate.",
  "Sınav ataması yapılamadı.": "Could not assign exam.",
  "Sınav ataması kaldırıldı.": "Exam assignment removed.",
  "Sınav ataması kaldırılamadı.": "Could not remove exam assignment.",
  "Sınav oluşturulamadı.": "Could not create exam.",
  "Sınav güncellenemedi.": "Could not update exam.",
  "Sınav ve soruları güncellendi.": "Exam and questions updated.",
  "Sınav soruları yüklenemedi.": "Could not load exam questions.",
  "Sınav cevapları yüklenemedi.": "Could not load exam answers.",
  "Sınav cevaplarınız kaydedildi ve puanlandı.": "Your exam answers have been submitted and scored.",
  "Sınav gönderilemedi.": "Could not submit exam.",
  "Cevaplarınız Başarıyla Kaydedildi!": "Your Answers Have Been Saved!",
  "Sınav Cevap Karşılaştırması": "Exam Answer Comparison",
  "Teknik Sınavlar & Soru İnceleme": "Technical Exams & Question Review",
  "Lütfen sınav başlığı giriniz.": "Please enter an exam title.",
  "Bu sınavda henüz soru bulunmuyor": "There are no questions in this exam yet",
  "Soru Ekle": "Add Question",
  "Soruyu Sil": "Delete Question",
  "Seçenek ekle": "Add option",
  "Seçeneği Sil": "Delete Option",
  "Soru Sayısı": "Questions",
  "Toplam Soru": "Total Questions",
  "Soru metni...": "Question text...",
  "Soru metnini yazınız...": "Write the question text...",
  "1. Seçenek": "Option 1",
  "2. Seçenek": "Option 2",
  "Doğru": "Correct",
  "✓ Doğru": "✓ Correct",
  "✓ Doğru Cevap": "✓ Correct Answer",
  "✕ Yanlış": "✕ Wrong",
  "Yanlış / Boş": "Wrong / Blank",
  "✓ Adayın Cevabı": "✓ Candidate's Answer",
  "✕ Adayın Cevabı": "✕ Candidate's Answer",
  "Başarı Puanı": "Passing Score",
  "Başarı Yüzdesi": "Success Rate",
  "Atanma Tarihi": "Assigned Date",
  "Sınava Giriş Tarihi": "Exam Date",
  "Atanıyor…": "Assigning…",
  "Bekliyor": "Pending",
  "Devam Ediyor": "In Progress",
  "Tamamlandı": "Completed",
  "Çözüldü": "Completed",
  "Cevap Bekliyor": "Awaiting Answer",
  "Teknik": "Technical",
  "Karakter": "Personality",
  "Karakter Analizi": "Personality Analysis",
  "İngilizce": "English",
  "İngilizce Sınavı": "English Exam",
  "Genel": "General",
  "Mülakat": "Interview",
  "Tür": "Type",
  "Tür *": "Type *",
  "Türü": "Type",
  "Başlık": "Title",
  "Başlık *": "Title *",
  "Başlık Ara...": "Search title...",
  "Açıklama": "Description",
  "Puan": "Score",
  "En Az": "Min",
  "En Çok": "Max",
  "1 – 5 Puan": "1 – 5 Score",

  // Evaluations
  "Yeni Değerlendirme Ekle": "Add New Evaluation",
  "Yeni Teknik Kriter Ekle": "Add New Technical Criterion",
  "Değerlendirme Başlığı": "Evaluation Title",
  "Değerlendirme Başlığı *": "Evaluation Title *",
  "Değerlendirme Detayları": "Evaluation Details",
  "Değerlendirme Tarihi": "Evaluation Date",
  "Değerlendirme Sayısı": "Total Evaluations",
  "Değerlendirme kriteri bulunamadı": "Evaluation criterion not found",
  "Değerlendirme kriteri eklendi.": "Evaluation criterion added.",
  "Değerlendirme kriteri güncellendi.": "Evaluation criterion updated.",
  "Değerlendirme kriteri silindi.": "Evaluation criterion deleted.",
  "Değerlendirme kaydedilemedi.": "Could not save evaluation.",
  "Değerlendirme ve puan kaydedildi.": "Evaluation and score saved.",
  "Değerlendirme açıklaması...": "Evaluation description...",
  "Değerlendirme yorumu...": "Evaluation comment...",
  "Değerlendiren": "Evaluator",
  "Değerlendirmeler ve Puan Ortalamaları": "Evaluations & Score Averages",
  "Teknik Değerlendirme": "Technical Evaluation",
  "Teknik Değerlendirme Kriterleri": "Technical Evaluation Criteria",
  "Genel Değerlendirme": "General Evaluation",
  "Kriter Başlığı": "Criterion Title",
  "Kriter Başlığı *": "Criterion Title *",
  "Kriter güncellenemedi.": "Could not update criterion.",
  "Kategori": "Category",
  "Genel Ortalama": "Overall Average",
  "Admin Ortalaması": "Admin Average",
  "Teknik Sorumlu Ort.": "Tech Supervisor Avg.",
  "Henüz değerlendirme yapılmamış.": "No evaluations yet.",
  "Bu aday için henüz değerlendirme veya yorum girilmemiş.":
    "No evaluations or comments have been entered for this candidate yet.",
  "Admin ve Teknik Sorumlu tarafından bu aday için girilen tüm puanlamalar ve yorumlar.":
    "All scores and comments entered by Admin and Technical Supervisor for this candidate.",
  "Hangi yetenekler incelenecek...": "Which skills will be evaluated...",
  "Örn: Asenkron Programlama & asyncpg": "e.g., Async Programming & asyncpg",
  "Örn: SQL ve Veritabanı Mimarisi": "e.g., SQL & Database Architecture",

  // Meetings & LiveKit Room & Video Recordings
  "Toplantılar": "Meetings",
  "Toplantılarım": "My Meetings",
  "Yeni Toplantı Planla": "Schedule New Meeting",
  "Toplantı Detayları": "Meeting Details",
  "Toplantı Detayları ve Notlar": "Meeting Details & Notes",
  "Toplantı Detayları & Kayıtlar": "Meeting Details & Recordings",
  "Toplantı kaydı bulunamadı": "Meeting record not found",
  "Toplantı Listesine Dön": "Back to Meetings",
  "← Toplantı Listesine Dön": "← Back to Meetings",
  "Toplantılara Dön": "Back to Meetings",
  "Toplantı Tarihi": "Meeting Date",
  "Toplantı Notları": "Meeting Notes",
  "Notları Düzenle": "Edit Notes",
  "Notları Kaydet": "Save Notes",
  "Notlar": "Notes",
  "Toplantı notlarınızı buraya yazınız...": "Write your meeting notes here...",
  "Bu toplantı için henüz not girilmemiş.": "No notes added for this meeting yet.",
  "Görüşme gündemi ve mülakat sırasında / sonrasında alınan değerlendirme notları.":
    "Meeting agenda and notes taken during / after the interview.",
  "Planlanmış toplantı bulunmuyor.": "No scheduled meetings found.",
  "Görüşme Bilgileri": "Meeting Information",
  "Görüşme Durumu": "Meeting Status",
  "Görüşme Konusu": "Meeting Topic",
  "Görüşme Gündemi": "Meeting Agenda",
  "Görüşme gündemi...": "Meeting agenda...",
  "Görüşmeci": "Interviewer",
  "Görüşmeci Ara...": "Search interviewer...",
  "Mülakatçı": "Interviewer",
  "Mülakatçı Ara...": "Search interviewer...",
  "Tarih": "Date",
  "Tarih *": "Date *",
  "Saat": "Time",
  "Saat *": "Time *",
  "Tarih & Saat": "Date & Time",
  "Planlandı": "Scheduled",
  "İptal Edildi": "Cancelled",
  "Görüşmeye Katıl": "Join Meeting",
  "Odaya Katıl": "Join Room",
  "Odaya Katılım Kapalı": "Room Closed",
  "Görüşmeyi Tamamla": "Complete Meeting",
  "Görüşmeyi Tamamlandı Olarak İşaretle": "Mark Meeting as Completed",
  "Görüşmeyi İptal Et": "Cancel Meeting",
  "Bu görüşme tamamlandığı için odaya tekrar girilemez":
    "This meeting is completed and cannot be rejoined",
  "Bu görüşme iptal edildiği için odaya girilemez":
    "This meeting is cancelled and cannot be joined",
  "Bu görüşme tamamlanmıştır": "This meeting has been completed",
  "Bu görüşme iptal edilmiştir": "This meeting has been cancelled",
  "Tamamlanan görüşmeye tekrar girilemez": "Cannot rejoin a completed meeting",
  "İptal edilen görüşmeye girilemez": "Cannot join a cancelled meeting",
  "Online görüşme başarıyla planlandı.": "Online meeting scheduled successfully.",
  "Görüşme planlanamadı.": "Could not schedule meeting.",
  "Görüşme durumu güncellenemedi.": "Could not update meeting status.",
  "Teknik Canlı Mülakatlar": "Technical Live Interviews",
  "Teknik mimari ve canlı mülakat görüşmesi.": "Technical architecture and live interview.",
  "Online Mülakat Odası": "Online Interview Room",
  "LiveKit Görüntülü Görüşme Odası": "LiveKit Video Interview Room",
  "Görüşme Odası Başlatılamadı": "Could Not Start Interview Room",
  "Görüşme odasına bağlanılamadı.": "Could not connect to the interview room.",
  "Görüşmeden Ayrıldınız": "You Left the Meeting",
  "İsterseniz odaya tekrar katılabilir veya toplantı detaylarını inceleyebilirsiniz.":
    "You can rejoin the room or review the meeting details.",
  "Tekrar Katıl": "Rejoin",
  "Tam Ekran": "Fullscreen",
  "Küçült": "Exit Fullscreen",
  "Tam Ekrandan Çık": "Exit Fullscreen",
  "Tam Ekrandan Çık (ESC)": "Exit Fullscreen (ESC)",
  "Kaydı Başlat": "Start Recording",
  "Kaydı Durdur": "Stop Recording",
  "Toplantı Video Kaydını Başlat": "Start Meeting Video Recording",
  "Video Kaydını Durdur ve Kaydet": "Stop and Save Video Recording",
  "Toplantı Video Kayıtları": "Meeting Video Recordings",
  "Görüşme odasındaki \"Kaydı Başlat\" butonuyla kaydedilen mülakat videoları.":
    "Interview videos recorded using the \"Start Recording\" button in the room.",
  "Video kayıtları yükleniyor...": "Loading video recordings...",
  "Bu toplantı için henüz kaydedilmiş video bulunmuyor.":
    "No video recordings have been saved for this meeting yet.",
  "Video kaydı yükleniyor...": "Uploading video recording...",
  "Video kaydınız sunucuya yükleniyor, lütfen bekleyin...":
    "Your video recording is uploading to the server, please wait...",
  "Toplantı video kaydı başlatıldı.": "Meeting video recording started.",
  "Toplantı video kaydı sunucuya ve veritabanına kaydedildi.":
    "Meeting video recording saved to server and database.",
  "Video kaydı başlatılamadı.": "Could not start video recording.",
  "Video kaydı iptal edildi.": "Video recording cancelled.",
  "Video kaydı silindi.": "Video recording deleted.",
  "Video kaydı silinemedi.": "Could not delete video recording.",
  "Video kaydı yüklenirken hata oluştu.": "Error uploading video recording.",
  "Bu video kaydını silmek istediğinize emin misiniz?":
    "Are you sure you want to delete this video recording?",
  "Tarayıcınız ekran/toplantı video kaydını desteklemiyor.":
    "Your browser does not support screen/meeting video recording.",
  "✓ Tüm kriterler eşleşti": "✓ All criteria matched",
  "✓ Eşleşti": "✓ Matched",
  "✕ Eşleşmedi": "✕ Not matched",
  "✓ Karşılıyor": "✓ Meets requirement",
  "✕ Karşılamıyor": "✕ Below requirement",
  "✓ Metinde bulundu": "✓ Found in text",
  "✕ Metinde bulunamadı": "✕ Not found in text",
  "Girilen eğitim filtresiyle eşleşen kayıt bulunamadı.": "No education entries matched the filter.",
  "Örn: İstanbul": "e.g., Istanbul",
  "Örn: Bilgisayar": "e.g., Computer Science",
  "Anahtar kelime...": "Keyword...",
  "Yenile": "Refresh",
  "Yenileniyor...": "Refreshing...",
  "CV üzerinden OCR analizini yeniden çalıştır": "Re-run OCR analysis on uploaded CV",
  "OCR analizi yenilendi.": "OCR analysis refreshed.",
  "OCR analizi yenilenemedi.": "Could not refresh OCR analysis.",
  "OCR Analiz Sonucu": "OCR Analysis Result",
  "Yorumu Kaydet": "Save Comment",
  "Yeni Yorum Ekle (": "Add New Comment (",
  "Yeni Değerlendirme Ekle (": "Add New Evaluation (",
  "— Doğru / Yanlış Cevap Analizi": "— Correct / Wrong Answer Analysis",
  "Teknik Yeterlilik": "Technical Proficiency",
  "Toplam Aday": "Total Candidates",
  "Yönet": "Manage",
  "gün": "days",
  "Toplam": "Total",
  "kayıt": "records",
  "Süre:": "Duration:",
  ". Soru": ". Question",
  ". Soru:": ". Question:",
  "Değerlendirmesi • Toplam": "Assessment • Total",
  "Sohbet genişliğini sürükleyerek ayarla": "Drag to resize chat width",
  "Belirtilmedi": "Not specified",
  "CV Bekleniyor": "Awaiting CV",
  "Detaylar": "Details",
  "Yüklenmedi": "Not Uploaded",
  "Çöz": "Solve",
  "İncele": "View",
  "Kopyala": "Copy",
  "Gizle": "Hide",
  "Üretiliyor...": "Generating...",
  "İndiriliyor...": "Downloading...",
  "Şifreyi Belirle ve Devam Et": "Set Password & Continue",
  "Örnek Soru": "Sample Question",
  "Yorumunuz kaydedildi.": "Your comment has been saved.",
  "Sınav silindi.": "Exam deleted.",
  "Sınav silinemedi.": "Could not delete exam.",
  "Aday eklenemedi.": "Could not add candidate.",
  "Aday silinemedi.": "Could not delete candidate.",
  "Kriter eklenemedi.": "Could not add criterion.",
  "Kriter silinemedi.": "Could not delete criterion.",
  "Atamayı Kaldır": "Remove Assignment",
  "Kişiye Sınav Ata": "Assign Exam",
  "Yanlış": "Wrong",
  "Boş": "Blank",
  "— Boş": "— Blank",
  "Boş Bırak": "Leave Blank",
  "Kalan Süre:": "Time Left:",
  "Seçimi Temizle (Boş Bırak)": "Clear Selection (Leave Blank)",
  "Süre doldu, cevaplarınız otomatik olarak kaydedildi.": "Time is up, your answers have been submitted automatically.",
  "Cevaplanan:": "Answered:",
  "Tamamlanan sınav ataması kaldırılamaz": "Completed exam assignment cannot be removed",
  "CV Filtrele": "Filter CVs",
  "Sunucu verileri yüklenemedi.": "Failed to load server data.",
};

/**
 * Translates exact matches and common dynamic Turkish UI patterns into English.
 * Returns the original string untouched when lang === "tr" or no rule matches.
 */
export function translateText(input: string, lang: Lang): string {
  if (lang === "tr" || !input) return input;

  const trimmed = input.trim();
  if (!trimmed) return input;

  const leading = input.slice(0, input.indexOf(trimmed));
  const trailing = input.slice(input.indexOf(trimmed) + trimmed.length);
  const normalized = trimmed.replace(/\s+/g, " ");

  const exact = TR_TO_EN[normalized];
  if (exact) {
    return `${leading}${exact}${trailing}`;
  }

  // Dynamic patterns
  let out = normalized;

  // "7 gün" -> "7 days"
  let m = out.match(/^(\d+)\s+gün$/);
  if (m) return `${leading}${m[1]} ${m[1] === "1" ? "day" : "days"}${trailing}`;

  // "CV Filtrele (2)" -> "Filter CVs (2)"
  m = out.match(/^CV Filtrele\s+\((\d+)\)$/);
  if (m) return `${leading}Filter CVs (${m[1]})${trailing}`;

  // "Toplam 12 kayıt" -> "Total 12 records"
  m = out.match(/^Toplam\s+(\d+)\s+kayıt$/);
  if (m) return `${leading}Total ${m[1]} records${trailing}`;

  // "Durdur (00:12)" -> "Stop (00:12)"
  m = out.match(/^Durdur\s+\((\d{2}:\d{2})\)$/);
  if (m) return `${leading}Stop (${m[1]})${trailing}`;

  // "Kayıt Alınıyor • 00:12" -> "Recording • 00:12"
  m = out.match(/^Kayıt Alınıyor\s*•\s*(\d{2}:\d{2})$/);
  if (m) return `${leading}Recording • ${m[1]}${trailing}`;

  // "Kayıt #1" -> "Recording #1"
  m = out.match(/^Kayıt\s+#(\d+)$/);
  if (m) return `${leading}Recording #${m[1]}${trailing}`;

  // "2 Kayıt" -> "2 Recordings"
  m = out.match(/^(\d+)\s+Kayıt$/);
  if (m) return `${leading}${m[1]} ${m[1] === "1" ? "Recording" : "Recordings"}${trailing}`;

  // "✓ 1 Kayıt Kaydedildi" -> "✓ 1 Recording Saved"
  m = out.match(/^✓\s*(\d+)\s+Kayıt Kaydedildi$/);
  if (m) {
    return `${leading}✓ ${m[1]} ${m[1] === "1" ? "Recording" : "Recordings"} Saved${trailing}`;
  }

  // "Süre: 01:20" -> "Duration: 01:20"
  m = out.match(/^Süre:\s*(.+)$/);
  if (m) return `${leading}Duration: ${m[1]}${trailing}`;

  // "30 dk" / "30 Dakika" -> "30 min"
  m = out.match(/^(\d+)\s*(dk|dakika|Dakika)$/);
  if (m) return `${leading}${m[1]} min${trailing}`;

  // "5 Soru" -> "5 Questions"
  m = out.match(/^(\d+)\s+Soru$/);
  if (m) return `${leading}${m[1]} ${m[1] === "1" ? "Question" : "Questions"}${trailing}`;

  // "Soru 1" / "Soru 1:" -> "Question 1"
  m = out.match(/^Soru\s+(\d+)(:?)$/);
  if (m) return `${leading}Question ${m[1]}${m[2]}${trailing}`;

  // "6 yıl" -> "6 years"
  m = out.match(/^(\d+(?:\.\d+)?)\s+yıl$/);
  if (m) return `${leading}${m[1]} years${trailing}`;

  // "<Name> — Online Mülakat" -> "<Name> — Online Interview"
  if (out.endsWith(" — Online Mülakat")) {
    out = out.replace(/ — Online Mülakat$/, " — Online Interview");
    return `${leading}${out}${trailing}`;
  }

  // Dynamic toast & UI patterns
  m = out.match(/^"(.+)" sınavı oluşturuldu\.$/);
  if (m) return `${leading}Exam "${m[1]}" created.${trailing}`;

  m = out.match(/^(\d+)\s+adaya sınav atandı\.$/);
  if (m) return `${leading}Exam assigned to ${m[1]} ${m[1] === "1" ? "candidate" : "candidates"}.${trailing}`;

  m = out.match(/^(\d+)\s+adayın açık sınav hakkı kaldırıldı\.$/);
  if (m) return `${leading}Removed open exam attempt for ${m[1]} ${m[1] === "1" ? "candidate" : "candidates"}.${trailing}`;

  m = out.match(/^(.+)\s+aday havuzuna eklendi\.$/);
  if (m) return `${leading}${m[1]} added to candidate pool.${trailing}`;

  m = out.match(/^(.+)\s+için giriş davet bağlantısı oluşturuldu\.$/);
  if (m) return `${leading}Login invitation link created for ${m[1]}.${trailing}`;

  m = out.match(/^Aday durumu "(.+)" olarak güncellendi\.$/);
  if (m) return `${leading}Candidate status updated to "${m[1]}".${trailing}`;

  m = out.match(/^Görüşme durumu "(.+)" olarak güncellendi\.$/);
  if (m) return `${leading}Meeting status updated to "${m[1]}".${trailing}`;

  m = out.match(/^Atamayı Kaldır\s+\((\d+)\)$/);
  if (m) return `${leading}Remove Assignment (${m[1]})${trailing}`;

  m = out.match(/^Kişiye Sınav Ata\s+\((\d+)\)$/);
  if (m) return `${leading}Assign Exam (${m[1]})${trailing}`;

  m = out.match(/^Son yüklenen dosya:\s*(.+)$/);
  if (m) return `${leading}Last uploaded file: ${m[1]}${trailing}`;

  m = out.match(/^(\d+)\s*\/\s*(\d+)\s+kriter eşleşti$/);
  if (m) return `${leading}${m[1]} / ${m[2]} criteria matched${trailing}`;

  m = out.match(/^✓ Eşleşti\s+\((\d+)\/(\d+)\)$/);
  if (m) return `${leading}✓ Matched (${m[1]}/${m[2]})${trailing}`;

  m = out.match(/^✕ Eksik\s+\((\d+)\/(\d+)\)$/);
  if (m) return `${leading}✕ Missing (${m[1]}/${m[2]})${trailing}`;

  // "12 sonuçtan 1-10 arası gösteriliyor." -> "Showing 1-10 of 12 results."
  m = out.match(/^(\d+)\s+sonuçtan\s+(\d+)-(\d+)\s+arası gösteriliyor\.$/);
  if (m) return `${leading}Showing ${m[2]}-${m[3]} of ${m[1]} results.${trailing}`;

  // "• Boş: 2" -> "• Blank: 2"
  m = out.match(/^•\s*Boş:\s*(\d+)$/);
  if (m) return `${leading}• Blank: ${m[1]}${trailing}`;

  // "Yeni Değerlendirme Ekle (Name)" -> "Add New Evaluation (Name)"
  m = out.match(/^Yeni Değerlendirme Ekle\s*\((.+)\)$/);
  if (m) return `${leading}Add New Evaluation (${m[1]})${trailing}`;

  // "Yeni Yorum Ekle (Name)" -> "Add New Comment (Name)"
  m = out.match(/^Yeni Yorum Ekle\s*\((.+)\)$/);
  if (m) return `${leading}Add New Comment (${m[1]})${trailing}`;

  // "<Name> — Doğru / Yanlış Cevap Analizi" -> "<Name> — Correct / Wrong Answer Analysis"
  if (out.endsWith("— Doğru / Yanlış Cevap Analizi")) {
    return `${leading}${out.replace(/— Doğru \/ Yanlış Cevap Analizi$/, "— Correct / Wrong Answer Analysis")}${trailing}`;
  }

  // "3. Seçenek" -> "Option 3"
  m = out.match(/^(\d+)\.\s*Seçenek$/);
  if (m) return `${leading}Option ${m[1]}${trailing}`;

  // "API isteği başarısız oldu (500)" -> "API request failed (500)"
  m = out.match(/^API isteği başarısız oldu\s*\((\d+)\)$/);
  if (m) return `${leading}API request failed (${m[1]})${trailing}`;

  // Confirm dialogs
  m = out.match(/^"(.+)" sınavını silmek istediğinize emin misiniz\?$/);
  if (m) return `${leading}Are you sure you want to delete the exam "${m[1]}"?${trailing}`;

  m = out.match(/^"(.+)" değerlendirme kriterini silmek istediğinize emin misiniz\?$/);
  if (m) return `${leading}Are you sure you want to delete the criterion "${m[1]}"?${trailing}`;

  m = out.match(/^"(.+)" kullanıcısını silmek istediğinize emin misiniz\?$/);
  if (m) return `${leading}Are you sure you want to delete the user "${m[1]}"?${trailing}`;

  m = out.match(/^(.+)\s+adlı adayı silmek istediğinize emin misiniz\?$/);
  if (m) return `${leading}Are you sure you want to delete the candidate ${m[1]}?${trailing}`;

  m = out.match(/^(\d+)\s+soru boş bırakıldı\. Sınavı bu şekilde tamamlamak istediğinize emin misiniz\?$/);
  if (m) return `${leading}${m[1]} ${m[1] === "1" ? "question is" : "questions are"} left blank. Are you sure you want to submit the exam?${trailing}`;

  return input;
}
