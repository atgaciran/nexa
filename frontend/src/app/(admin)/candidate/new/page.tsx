"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function NewCandidatePage() {
  const router = useRouter();
  const { addApplicant } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [appliedPosition, setAppliedPosition] = useState('Senior Frontend Developer');
  const [preNotes, setPreNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    addApplicant({
      firstName,
      lastName,
      email,
      phone,
      address,
      appliedPosition,
      status: 'YENI_BASVURU',
      preInterviewNotes: preNotes,
      kvkkApproved: false,
    });

    router.push('/candidate');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/candidate"
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 transition-colors"
        >
          ←
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sisteme Yeni Aday Ekle</h1>
          <p className="text-xs text-slate-500">İsim, soyisim, iletişim ve adres bilgilerini girin.</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Aday Adı *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Örn: Selin"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Aday Soyadı *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Örn: Aydın"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-posta Adresi *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="selin.aydin@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Telefon Numarası *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+90 5XX XXX XX XX"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Başvurulan Pozisyon *</label>
              <input
                type="text"
                required
                value={appliedPosition}
                onChange={(e) => setAppliedPosition(e.target.value)}
                placeholder="Örn: Full Stack Engineer"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Açık Adres (İlçe, İl) *</label>
            <textarea
              rows={2}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Örn: Çankaya, Ankara"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">İlk Ön Görüşme Notları (Opsiyonel)</label>
            <textarea
              rows={2}
              value={preNotes}
              onChange={(e) => setPreNotes(e.target.value)}
              placeholder="İlk iletişim izlenimi, maaş beklentisi..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0d428c]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Link
              href="/candidate"
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Vazgeç
            </Link>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-bold text-white bg-[#0d428c] hover:bg-[#0a3570] rounded-xl shadow-sm"
            >
              Adayı Sisteme Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

