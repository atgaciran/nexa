"use client";

import React, { useState, useEffect } from "react";
import ClientLayout from "@/components/layout/ClientLayout";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/types";

export default function ProfilePage() {
  const { currentUser, currentRole, updateCurrentUser, changePassword, currentApplicant } = useAuth();

  // Form State
  const [formData, setFormData] = useState({
    name: currentUser.name || "",
    email: currentUser.email || "",
    phone: currentUser.phone || "",
    title: currentUser.title || "",
    department: currentUser.department || "",
    address: currentUser.address || "",
    bio: currentUser.bio || "",
  });

  // Şifre State
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [passwordSuccessToast, setPasswordSuccessToast] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Kullanıcı değiştikçe formu senkronize et
  useEffect(() => {
    setFormData({
      name: currentUser.name || "",
      email: currentUser.email || "",
      phone: currentUser.phone || "",
      title: currentUser.title || "",
      department: currentUser.department || "",
      address: currentUser.address || "",
      bio: currentUser.bio || "",
    });
  }, [currentUser]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    setTimeout(() => {
      updateCurrentUser({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        title: formData.title,
        department: formData.department,
        address: formData.address,
        bio: formData.bio,
      });

      setIsSaving(false);
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 4000);
    }, 400);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!passwords.newPassword || passwords.newPassword.length < 6) {
      setPasswordError("Yeni şifre en az 6 karakter olmalıdır.");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("Yeni şifreler birbiriyle eşleşmiyor.");
      return;
    }

    try {
      await changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordSuccessToast(true);
      setTimeout(() => setPasswordSuccessToast(false), 4000);
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Şifre güncellenemedi.");
    }
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case "ADMIN":
        return {
          icon: "👑",
          label: "Sistem Yöneticisi (Admin)",
          classes: "bg-purple-100 text-purple-800 border-purple-200",
        };
      case "TEKNIK_SORUMLU":
        return {
          icon: "💻",
          label: "Teknik Mülakat Sorumlusu",
          classes: "bg-blue-100 text-blue-800 border-blue-200",
        };
      case "ADAY":
        return {
          icon: "👤",
          label: "İş Adayı",
          classes: "bg-emerald-100 text-emerald-800 border-emerald-200",
        };
    }
  };

  const roleInfo = getRoleBadge(currentRole);

  return (
    <ClientLayout>
      <div className="space-y-6 max-w-6xl mx-auto pb-12">
        {/* Başarı Bildirim Banner'ı */}
        {showSuccessToast && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                ✓
              </div>
              <div>
                <p className="font-semibold text-sm">Profiliniz başarıyla güncellendi!</p>
                <p className="text-xs text-emerald-700">Değişiklikler sistem genelinde ve başlıkta anında aktif edildi.</p>
              </div>
            </div>
            <button
              onClick={() => setShowSuccessToast(false)}
              className="text-emerald-600 hover:text-emerald-900 font-bold px-2 py-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Şifre Başarı Bildirimi */}
        {passwordSuccessToast && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                ✓
              </div>
              <div>
                <p className="font-semibold text-sm">Şifreniz güncellendi!</p>
                <p className="text-xs text-emerald-700">Gelecek oturumlarınızda yeni şifreniz geçerli olacaktır.</p>
              </div>
            </div>
            <button
              onClick={() => setPasswordSuccessToast(false)}
              className="text-emerald-600 hover:text-emerald-900 font-bold px-2 py-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* ÜST PROFİL BİLGİ KARTI */}
        <div className="bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-50 to-indigo-50/20 rounded-full blur-3xl -z-0 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Büyük Avatar */}
            <div className="relative group shrink-0">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#0d428c] to-blue-500 text-white flex items-center justify-center text-3xl font-extrabold shadow-md border-4 border-white ring-1 ring-gray-200">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full flex items-center justify-center border border-gray-200 shadow-2xs">
                <span className="text-sm">{roleInfo.icon}</span>
              </div>
            </div>

            {/* Kullanıcı Özeti */}
            <div className="flex-1 text-center md:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                  {currentUser.name}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${roleInfo.classes}`}>
                  {roleInfo.icon} {roleInfo.label}
                </span>
              </div>

              <p className="text-sm text-gray-600 font-medium">
                {currentUser.title || "Kullanıcı"}
              </p>

              {/* Bilgi Çipleri */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 pt-2 text-xs text-gray-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {currentUser.email}
                </span>

                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {currentUser.phone || "Telefon belirtilmemiş"}
                </span>

                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  {currentUser.department || "Nexa Ekibi"}
                </span>

                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Kayıt: {currentUser.createdAt}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ANA FORM VE YAN BİLEŞENLER */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* SOL: PROFİL DÜZENLEME FORMU (2 Kolon) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Kişisel & İletişim Bilgileri</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Bilgilerinizi düzenleyip kaydederek sistemdeki kaydınızı güncel tutun.
                  </p>
                </div>
                <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium">
                  ID: {currentUser.id}
                </span>
              </div>

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Ad Soyad */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Ad Soyad <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="Örn: Tolga Seymen"
                    />
                  </div>

                  {/* E-posta */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      E-posta Adresi <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="ornek@nexa.com"
                    />
                  </div>

                  {/* Telefon */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Telefon Numarası
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="+90 532 000 00 00"
                    />
                  </div>

                  {/* Unvan / Pozisyon */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Unvan / Başvurulan Pozisyon
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="Örn: Senior Frontend Developer"
                    />
                  </div>

                  {/* Departman */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Departman / Birim
                    </label>
                    <input
                      type="text"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="Örn: Bilgi Teknolojileri / Yazılım"
                    />
                  </div>

                  {/* Adres */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      İkametgah / Adres
                    </label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="Şehir, İlçe veya Açık Adres"
                    />
                  </div>

                  {/* Biyografi / Notlar */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Hakkımda / Profesyonel Biyografi
                    </label>
                    <textarea
                      name="bio"
                      rows={3}
                      value={formData.bio}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c] transition-all"
                      placeholder="Kendiniz veya kariyer hedefleriniz hakkında kısa bilgi..."
                    />
                  </div>
                </div>

                {/* Form Gönder Butonu */}
                <div className="pt-4 flex justify-end items-center gap-3 border-t border-gray-100">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2.5 bg-[#0d428c] hover:bg-[#0a3570] text-white text-sm font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        <span>Kaydediliyor...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Değişiklikleri Kaydet</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* SAĞ KOLON: ŞİFRE & ROL YETKİLERİ */}
          <div className="space-y-6">
            {/* Şifre Güncelleme Kartı */}
            <div className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-xs">
              <h3 className="text-base font-bold text-gray-900 mb-1 flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Güvenlik & Şifre
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Hesap güvenliğinizi korumak için güçlü bir şifre kullanın.
              </p>

              {passwordError && (
                <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                  {passwordError}
                </div>
              )}

              <form onSubmit={handlePasswordSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Mevcut Şifre</label>
                  <input
                    type="password"
                    required
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c]"
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Yeni Şifre</label>
                  <input
                    type="password"
                    required
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c]"
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Yeni Şifre Tekrar</label>
                  <input
                    type="password"
                    required
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-gray-300 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0d428c]/20 focus:border-[#0d428c]"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Şifreyi Güncelle
                </button>
              </form>
            </div>

            {/* Rol & Sistem Yetkileri Kartı */}
            <div className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Rol & Sistem Yetkileri
                </h3>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${roleInfo.classes}`}>
                  {roleInfo.label}
                </span>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                Bu hesaba tanımlanmış yetkiler ve erişim kapsamı:
              </p>

              <div className="space-y-2 text-xs text-gray-700">
                {currentRole === "ADMIN" && (
                  <>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50/50 border border-purple-100">
                      <span className="text-purple-600 font-bold">✓</span>
                      <span>Yeni Aday & Kullanıcı Ekleme / Düzenleme</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50/50 border border-purple-100">
                      <span className="text-purple-600 font-bold">✓</span>
                      <span>Ön Görüşme Notları & Değerlendirme Girişi</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50/50 border border-purple-100">
                      <span className="text-purple-600 font-bold">✓</span>
                      <span>Sınav Oluşturma & Adaya Sınav Atama</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50/50 border border-purple-100">
                      <span className="text-purple-600 font-bold">✓</span>
                      <span>Aday Kabul / Red Durumu Güncelleme</span>
                    </div>
                  </>
                )}
                {currentRole === "TEKNIK_SORUMLU" && (
                  <>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-50/50 border border-blue-100">
                      <span className="text-blue-600 font-bold">✓</span>
                      <span>Aday Teknik İnceleme & Puanlama</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-50/50 border border-blue-100">
                      <span className="text-blue-600 font-bold">✓</span>
                      <span>Değerlendirme Kriteri & Puan Belirleme</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-50/50 border border-blue-100">
                      <span className="text-blue-600 font-bold">✓</span>
                      <span>Teknik Sınav & Sonuç İnceleme</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-50/50 border border-blue-100">
                      <span className="text-blue-600 font-bold">✓</span>
                      <span>Online Teknik Mülakatlara Katılım</span>
                    </div>
                  </>
                )}
                {currentRole === "ADAY" && (
                  <>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Başvuru Durumu ve Süreç Takibi</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Atanan Test / Sınavları Çözme</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>Online Görüşme & Mülakat Bağlantıları</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50/50 border border-emerald-100">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>KVKK Metnini İnceleme ve Onaylama</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Aday Rolü İçin Ek KVKK ve Süreç Durumu */}
            {currentRole === "ADAY" && currentApplicant && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-5 text-xs text-emerald-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-950">
                  <span>📄</span> Aday Başvuru Durumu
                </div>
                <div className="flex justify-between py-1 border-b border-emerald-200/60">
                  <span className="text-emerald-700">Başvuru Pozisyonu:</span>
                  <span className="font-semibold">{currentApplicant.appliedPosition}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-emerald-200/60">
                  <span className="text-emerald-700">KVKK Onayı:</span>
                  <span className="font-semibold">{currentApplicant.kvkkApproved ? "✓ Onaylandı" : "Bekliyor"}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-emerald-700">Aşama:</span>
                  <span className="font-semibold">{currentApplicant.status}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ClientLayout>
  );
}
