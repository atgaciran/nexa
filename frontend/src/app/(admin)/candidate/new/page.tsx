"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function NewCandidatePage() {
  const router = useRouter();
  const { addApplicant } = useAuth();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [appliedPosition, setAppliedPosition] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    addApplicant({
      firstName,
      lastName,
      email,
      phone,
      address: address || "Belirtilmedi",
      appliedPosition: appliedPosition || "Yazılım Geliştirici",
      status: "YENI_BASVURU",
      preInterviewNotes: "",
      kvkkApproved: false,
    });

    router.push("/candidate");
  };

  return (
    <div className="max-w-3xl mx-auto pt-4 space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <Link
          href="/candidate"
          className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors"
          aria-label="Geri Dön"
        >
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
        <h1 className="text-2xl font-bold text-black">Aday Ekle</h1>
      </div>

      {/* Form Kartı (Mockup: soft gray rounded box) */}
      <div className="bg-[#EFEFEF] rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-gray-800 mb-1.5">İsim</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-800 mb-1.5">Soyisim</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-800 mb-1.5">E-posta</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-800 mb-1.5">Telefon</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium text-gray-800 mb-1.5">Pozisyon (Opsiyonel)</label>
              <input
                type="text"
                value={appliedPosition}
                onChange={(e) => setAppliedPosition(e.target.value)}
                placeholder="Örn: Frontend Developer"
                className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-800 mb-1.5">Adres (Opsiyonel)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Örn: Kadıköy, İstanbul"
                className="w-full px-3 py-2 text-sm bg-transparent border border-gray-500/80 rounded-md outline-none focus:border-[#0d428c] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="submit"
              className="px-6 py-2 text-xs font-semibold text-white bg-ui-add hover:bg-ui-add-hover rounded-md transition-colors cursor-pointer"
            >
              Aday Ekle
            </button>
            <Link
              href="/candidate"
              className="px-6 py-2 text-xs font-semibold text-gray-800 bg-ui-cancel hover:bg-ui-cancel-hover rounded-md transition-colors"
            >
              İptal
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
