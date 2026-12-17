"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";

interface KvkkModalProps {
  readOnly?: boolean;
  onClose?: () => void;
}

export function KvkkModal({ readOnly = false, onClose }: KvkkModalProps) {
  const router = useRouter();
  const { currentApplicant, approveKVKK, logout } = useAuth();
  const [isChecked, setIsChecked] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = textRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) {
      setScrolledToEnd(true);
    }
  };

  const handleApprove = () => {
    if (!currentApplicant || !isChecked || !scrolledToEnd) return;
    approveKVKK(currentApplicant.id);
  };

  const handleDeclineLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kvkk-modal-title"
      className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Başlık */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50/70">
          <div>
            <h2 id="kvkk-modal-title" className="text-base font-bold text-gray-900">
              KVKK Aydınlatma & Açık Rıza Metni
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              6698 Sayılı Kişisel Verilerin Korunması Kanunu — Belge: KVKK-2026-NX
            </p>
          </div>
          {readOnly && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-700 text-lg font-bold px-1.5 cursor-pointer"
              aria-label="Kapat"
            >
              ✕
            </button>
          )}
        </div>

        {/* Kaydırılabilir KVKK Metni */}
        <div className="p-6 space-y-4">
          {readOnly && currentApplicant?.kvkkApprovedAt && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              ✓ Bu metin <strong>{currentApplicant.kvkkApprovedAt}</strong> tarihinde onaylanmıştır.
            </div>
          )}

          <div
            ref={textRef}
            onScroll={handleScroll}
            className="max-h-72 overflow-y-auto p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-700 space-y-3 leading-relaxed"
          >
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında, kişisel verileriniz
              şirketimiz tarafından aşağıda açıklanan amaçlar doğrultusunda işlenmektedir.
            </p>
            <h4 className="font-bold text-gray-900">1. Veri Sorumlusu</h4>
            <p>
              Şirketimiz, işe alım ve aday değerlendirme süreçleri kapsamında veri sorumlusu sıfatıyla
              hareket etmektedir.
            </p>
            <h4 className="font-bold text-gray-900">2. Kişisel Verilerin İşlenme Amaçları</h4>
            <p>
              Başvuru süreçlerinin yürütülmesi, yetkinlik ve teknik sınavların uygulanması, çevrimiçi
              mülakat organizasyonu, iletişim faaliyetlerinin gerçekleştirilmesi ve yasal yükümlülüklerin
              yerine getirilmesi amacıyla işlenmektedir.
            </p>
            <h4 className="font-bold text-gray-900">3. Kişisel Verilerin Aktarılması</h4>
            <p>
              Kişisel verileriniz yalnızca yasal zorunluluklar ve yetkili kamu kurumlarıyla sınırlı olmak
              üzere aktarılabilir; üçüncü taraflarla ticari amaçla paylaşılmaz.
            </p>
            <h4 className="font-bold text-gray-900">4. Toplama Yöntemi ve Hukuki Sebep</h4>
            <p>
              Başvuru formları, özgeçmiş belgeleri, elektronik sınav ortamları ve mülakat platformları
              üzerinden elektronik ortamda toplanmaktadır.
            </p>
            <h4 className="font-bold text-gray-900">5. KVKK&apos;nın 11. Maddesi Kapsamındaki Haklarınız</h4>
            <p>
              Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep
              etme, amacına uygun kullanılıp kullanılmadığını öğrenme, eksik veya yanlış işlenmişse
              düzeltilmesini veya silinmesini talep etme haklarına sahipsiniz.
            </p>
            {!readOnly && (
              <p className="pt-2 font-semibold text-gray-900">
                Devam edebilmek için lütfen metni sonuna kadar okuduğunuzu onaylayınız.
              </p>
            )}
          </div>

          {readOnly ? (
            <div className="flex justify-end pt-1">
              <Button variant="primary" size="sm" onClick={onClose}>
                Kapat
              </Button>
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={!scrolledToEnd}
                  onChange={(e) => setIsChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0d428c] cursor-pointer disabled:cursor-not-allowed"
                />
                <span className="text-xs sm:text-sm text-gray-800">
                  KVKK Aydınlatma ve Açık Rıza Metni&apos;ni okudum, anladım ve kişisel verilerimin
                  belirtilen kapsamda işlenmesini onaylıyorum.
                </span>
              </label>

              {!scrolledToEnd && (
                <p className="text-xs text-amber-600 italic">
                  * Onay kutusunu aktifleştirmek için lütfen yukarıdaki metni sonuna kadar kaydırınız.
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleDeclineLogout}
                  className="text-xs font-semibold text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  Onaylamıyorum (Çıkış Yap)
                </button>
                <Button
                  variant="save"
                  size="sm"
                  disabled={!isChecked || !scrolledToEnd}
                  onClick={handleApprove}
                >
                  Okudum ve Onaylıyorum
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Aday rolündeki kullanıcı henüz KVKK onayı vermediyse panele erişmeden önce
 * kapatılamayan zorunlu KVKK modalını otomatik olarak açar.
 */
export function KvkkConsentGate() {
  const { currentRole, currentApplicant, isHydrating } = useAuth();
  if (currentRole !== "ADAY" || isHydrating || !currentApplicant || currentApplicant.kvkkApproved) {
    return null;
  }
  return <KvkkModal />;
}
